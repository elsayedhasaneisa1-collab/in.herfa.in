#!/usr/bin/env node
/**
 * Peak-hour load probe for the running site.
 *
 *   node scripts/load-test.mjs [--url http://127.0.0.1:3000/] [--concurrency 40] [--seconds 15] [--paths /,/shop,/craftsmen]
 *
 * Prints requests/sec, latency percentiles, the status-code mix and (when /api/health is
 * reachable) the single-flight / queue counters, so a spike can be verified instead of assumed.
 * No dependencies: uses Node's global fetch with a bounded worker pool.
 */
const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};

const base = arg("url", process.env.LOAD_URL || "http://127.0.0.1:3000");
const concurrency = Math.max(1, Number(arg("concurrency", "40")) || 40);
const seconds = Math.max(1, Number(arg("seconds", "15")) || 15);
const paths = arg("paths", "/,/shop,/craftsmen,/jobs,/requests")
  .split(",")
  .map((p) => p.trim())
  .filter(Boolean);

const latencies = [];
const statuses = new Map();
let done = 0;
const deadline = Date.now() + seconds * 1000;

async function worker(index) {
  let cursor = index * 977 + 1;
  while (Date.now() < deadline) {
    const path = paths[cursor % paths.length];
    cursor += 1;
    const started = performance.now();
    try {
      const res = await fetch(`${base}${path}`, {
        redirect: "manual",
        headers: {
          "user-agent": "hirfati-loadtest",
          // each request pretends to come from a different visitor, like real peak-hour traffic
          "x-forwarded-for": `10.${(cursor >> 16) & 255}.${(cursor >> 8) & 255}.${cursor & 255}`,
        },
      });
      await res.arrayBuffer();
      statuses.set(res.status, (statuses.get(res.status) ?? 0) + 1);
    } catch {
      statuses.set("ERR", (statuses.get("ERR") ?? 0) + 1);
    } finally {
      latencies.push(performance.now() - started);
      done += 1;
    }
  }
}

const startedAt = Date.now();
await Promise.all(Array.from({ length: concurrency }, (_, i) => worker(i)));
const elapsed = (Date.now() - startedAt) / 1000;

latencies.sort((a, b) => a - b);
const pct = (p) => {
  if (!latencies.length) return 0;
  const at = Math.min(latencies.length - 1, Math.floor((p / 100) * latencies.length));
  return Math.round(latencies[at]);
};

const health = await fetch(`${base}/api/health`)
  .then((r) => r.json())
  .catch(() => null);

console.log(
  JSON.stringify(
    {
      target: base,
      paths,
      concurrency,
      seconds,
      requests: done,
      requestsPerSecond: Math.round(done / elapsed),
      latencyMs: {
        p50: pct(50),
        p90: pct(90),
        p95: pct(95),
        p99: pct(99),
        max: Math.round(latencies[latencies.length - 1] ?? 0),
      },
      statuses: Object.fromEntries([...statuses].sort((a, b) => String(a[0]).localeCompare(String(b[0])))),
      serverLoad: health?.load ?? health ?? null,
    },
    null,
    2,
  ),
);
