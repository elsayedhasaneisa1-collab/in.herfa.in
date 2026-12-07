/**
 * Peak-hour load protection.
 *
 * Three independent mechanisms that keep the site responsive when traffic spikes:
 *
 *  1. **Single-flight** — concurrent requests for the same cold cache key share ONE database
 *     query instead of stampeding PostgreSQL (a "thundering herd" on a cache expiry is the
 *     classic way a marketplace falls over at peak time).
 *  2. **Bounded concurrency (semaphore)** — at most `MAX_INFLIGHT` database reads run at once,
 *     matched to the connection pool. Further callers wait in a short bounded queue; if the
 *     queue itself times out the read is *shed* and the caller serves a cached/empty shell
 *     instead of pinning a request thread. A site that is slightly stale beats a site that
 *     stops answering.
 *  3. **Jittered TTLs** — cache entries spread their expiry so a whole page's keys never
 *     expire in the same second.
 *
 * All counters are per instance, cheap, and exposed (numbers only) by /api/health so the owner
 * can watch the queue during a campaign or a rush hour.
 */

const MAX_INFLIGHT = (() => {
  const fallback = process.env.VERCEL ? 4 : 8;
  const value = Number(process.env.DB_MAX_INFLIGHT ?? fallback);
  return Math.min(24, Math.max(1, Number.isFinite(value) ? value : fallback));
})();

/** How long a caller may wait for a database slot before its read is shed. */
const QUEUE_TIMEOUT_MS = Math.min(8_000, Math.max(250, Number(process.env.DB_QUEUE_TIMEOUT_MS ?? 2_500)));

type Stats = {
  inflight: number;
  queued: number;
  startedAt: number;
  reads: number;
  coalesced: number;
  shed: number;
  errors: number;
  maxWaitMs: number;
  totalWaitMs: number;
  peakQueue: number;
};

/**
 * Counters live on globalThis so every route bundle in the same process (pages, route handlers,
 * the health check) reports the same picture — Next compiles each entry into its own module registry.
 */
const globalForLoad = globalThis as typeof globalThis & { __hirfatiLoadStats?: Stats };
const stats: Stats =
  globalForLoad.__hirfatiLoadStats ??
  (globalForLoad.__hirfatiLoadStats = {
    inflight: 0,
    queued: 0,
    startedAt: Date.now(),
    reads: 0,
    coalesced: 0,
    shed: 0,
    errors: 0,
    maxWaitMs: 0,
    totalWaitMs: 0,
    peakQueue: 0,
  });

type Waiter = { resolve: () => void; reject: (error: Error) => void; timer: ReturnType<typeof setTimeout> };
const waiters: Waiter[] = [];

class ShedError extends Error {
  constructor() {
    super("database is at capacity (load shed)");
    this.name = "ShedError";
  }
}

function release() {
  stats.inflight = Math.max(0, stats.inflight - 1);
  const next = waiters.shift();
  if (next) {
    clearTimeout(next.timer);
    stats.queued = Math.max(0, stats.queued - 1);
    stats.inflight += 1;
    next.resolve();
  }
}

function acquire(): Promise<void> {
  if (stats.inflight < MAX_INFLIGHT && waiters.length === 0) {
    stats.inflight += 1;
    return Promise.resolve();
  }
  if (waiters.length >= MAX_INFLIGHT * 40) {
    stats.shed += 1;
    return Promise.reject(new ShedError());
  }
  stats.queued += 1;
  stats.peakQueue = Math.max(stats.peakQueue, stats.queued);
  return new Promise<void>((resolve, reject) => {
    const started = Date.now();
    const waiter: Waiter = {
      resolve: () => {
        const waited = Date.now() - started;
        stats.totalWaitMs += waited;
        stats.maxWaitMs = Math.max(stats.maxWaitMs, waited);
        resolve();
      },
      reject: (error: Error) => reject(error),
      timer: setTimeout(() => {
        const index = waiters.indexOf(waiter);
        if (index >= 0) waiters.splice(index, 1);
        stats.queued = Math.max(0, stats.queued - 1);
        stats.shed += 1;
        reject(new ShedError());
      }, QUEUE_TIMEOUT_MS),
    };
    waiters.push(waiter);
  });
}

/**
 * Run one database read inside a slot. Rejects with ShedError when the system is saturated,
 * so callers can fall back to cached data instead of queueing forever.
 */
export async function withDbSlot<T>(read: () => Promise<T>): Promise<T> {
  await acquire();
  stats.reads += 1;
  try {
    return await read();
  } catch (error) {
    stats.errors += 1;
    throw error;
  } finally {
    release();
  }
}

const inflightReads = new Map<string, Promise<unknown>>();

/**
 * Collapse identical concurrent reads into one query. The promise is removed as soon as it
 * settles, so a later request still re-reads (the Next Data Cache handles real caching).
 */
export function singleFlight<T>(key: string, read: () => Promise<T>): Promise<T> {
  const existing = inflightReads.get(key) as Promise<T> | undefined;
  if (existing) {
    stats.coalesced += 1;
    return existing;
  }
  const promise = read().finally(() => {
    inflightReads.delete(key);
  }) as Promise<T>;
  inflightReads.set(key, promise);
  return promise;
}

/** Spread cache expiry: ±12% so a page's keys never all expire in the same second. */
export function jitter(seconds: number): number {
  if (!Number.isFinite(seconds) || seconds <= 0) return seconds;
  const spread = seconds * 0.12;
  return Math.max(1, Math.round(seconds + (Math.random() * 2 - 1) * spread));
}

/**
 * Adaptive degradation for rush hour.
 *
 * When the database queue backs up (or reads are being shed), pages render in a **lite** mode:
 * the optional, heavy blocks (sponsored slots, work showcase, long feature grid, geo query) are
 * skipped so the CPU budget goes to the core content. Latency stays flat and every visitor still
 * gets the hero, search, directory, store and jobs — nothing 500s. It switches back by itself as
 * soon as the queue drains.
 */
let lastCongestion = 0;
/** Event-loop lag is the honest CPU signal: when rendering saturates the core, it climbs. */
const lagMonitor = globalThis as typeof globalThis & {
  __hirfatiLagTimer?: ReturnType<typeof setInterval>;
  __hirfatiLagMs?: number;
};
if (!lagMonitor.__hirfatiLagTimer) {
  let expected = Date.now() + 200;
  lagMonitor.__hirfatiLagTimer = setInterval(() => {
    const now = Date.now();
    lagMonitor.__hirfatiLagMs = Math.max(0, now - expected);
    expected = now + 200;
    if ((lagMonitor.__hirfatiLagMs ?? 0) > 120) lastCongestion = now;
  }, 200);
  // never keep the process alive just for metrics
  (lagMonitor.__hirfatiLagTimer as { unref?: () => void }).unref?.();
}
function noteCongestion() {
  if (stats.shed > 0 || stats.queued > MAX_INFLIGHT * 2 || (lagMonitor.__hirfatiLagMs ?? 0) > 120) {
    lastCongestion = Date.now();
  }
}
export function isDegraded(): boolean {
  if (process.env.FORCE_LITE_MODE === "1") return true;
  noteCongestion();
  return Date.now() - lastCongestion < 20_000;
}
export function currentLagMs() {
  return lagMonitor.__hirfatiLagMs ?? 0;
}

/** Numbers only — safe to expose on the public health check. */
export function loadSnapshot() {
  return {
    inflight: stats.inflight,
    queued: stats.queued,
    peakQueue: stats.peakQueue,
    maxInflight: MAX_INFLIGHT,
    reads: stats.reads,
    coalesced: stats.coalesced,
    shed: stats.shed,
    errors: stats.errors,
    avgQueueWaitMs: stats.reads ? Math.round(stats.totalWaitMs / Math.max(1, stats.coalesced + stats.reads)) : 0,
    maxQueueWaitMs: stats.maxWaitMs,
    degraded: isDegraded(),
    eventLoopLagMs: currentLagMs(),
    uptimeSeconds: Math.round((Date.now() - stats.startedAt) / 1000),
  };
}

export { ShedError, MAX_INFLIGHT };
