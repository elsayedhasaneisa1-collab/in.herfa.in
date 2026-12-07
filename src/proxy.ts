import { NextResponse, type NextRequest } from "next/server";

/**
 * Supabase shield (runs before pages / API / server actions).
 *
 * NAT-safe design (many Egyptian mobile users share one public IP):
 *  - signed-in users get their OWN budget keyed by their session cookie, never shared by IP
 *  - anonymous traffic is budgeted per IP with generous limits
 *  - router prefetches are not counted (a page with many links prefetches dozens)
 *  - auth pages (login / register / join / password reset / team invite) are never blocked here —
 *    they have their own durable brute-force protection inside the server actions
 * Env: RATE_LIMIT_PER_MIN (anon reads, default 1200), RATE_LIMIT_WRITES_PER_MIN (anon writes, 180),
 *      signed-in users get 2x those budgets.
 */
const WINDOW_MS = 60_000;
const READS = Math.max(120, Number(process.env.RATE_LIMIT_PER_MIN ?? 1200) || 1200);
const WRITES = Math.max(30, Number(process.env.RATE_LIMIT_WRITES_PER_MIN ?? 180) || 180);
const MAX_TRACKED = 50_000;
const AUTH_PATHS = /^\/(login|register|join|join-team|forgot-password|reset-password)(\/|$)/;

// Anti-flood burst window (on top of the per-minute budgets): scripted floods are cut within
// seconds while normal browsing / NAT-shared users never come close.
const BURST_MS = 10_000;
const BURST_READS = Math.max(40, Number(process.env.RATE_LIMIT_BURST_READS ?? 150) || 150);
const BURST_WRITES = Math.max(10, Number(process.env.RATE_LIMIT_BURST_WRITES ?? 25) || 25);

type Bucket = { reads: number; writes: number; reset: number; bReads: number; bWrites: number; bReset: number };
const buckets = new Map<string, Bucket>();

function clientIp(req: NextRequest) {
  return (
    req.headers.get("x-real-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "local"
  ).slice(0, 64);
}

function isPrefetch(req: NextRequest) {
  return (
    req.headers.has("next-router-prefetch") ||
    req.headers.get("purpose") === "prefetch" ||
    (req.headers.get("sec-purpose") ?? "").includes("prefetch")
  );
}

/** Forward the pathname so server components can tell a deep probe from a normal redirect. */
function forward(req: NextRequest) {
  const headers = new Headers(req.headers);
  headers.set("x-hirfa-path", req.nextUrl.pathname.slice(0, 200));
  return NextResponse.next({ request: { headers } });
}

/** A real session token is exactly 64 hex chars — anything else is treated as anonymous. */
const SESSION_RE = /^[a-f0-9]{64}$/;
/** Per-IP ceiling that applies to EVERY request (signed in or not, page or prefetch): 3× the anon
 *  budget, so a whole office / carrier NAT behind one IP is fine, but rotating fake session cookies
 *  or forged prefetch headers can no longer escape throttling. */
const IP_CEILING = 3;
/** Sign-in / sign-up pages keep their own durable lockout, but are still bounded per IP. */
const AUTH_WRITES_PER_MIN = Math.max(20, Number(process.env.RATE_LIMIT_AUTH_WRITES_PER_MIN ?? 60) || 60);

function bucketFor(key: string, now: number) {
  let b = buckets.get(key);
  if (!b || now > b.reset) {
    b = { reads: 0, writes: 0, reset: now + WINDOW_MS, bReads: 0, bWrites: 0, bReset: now + BURST_MS };
    buckets.set(key, b);
  }
  if (now > b.bReset) {
    b.bReads = 0;
    b.bWrites = 0;
    b.bReset = now + BURST_MS;
  }
  return b;
}

function count(b: Bucket, isWrite: boolean) {
  if (isWrite) {
    b.writes += 1;
    b.bWrites += 1;
  } else {
    b.reads += 1;
    b.bReads += 1;
  }
}

/** Returns the reset time when the bucket is over its budget (× factor), else 0. */
function over(b: Bucket, factor: number) {
  if (b.bReads > BURST_READS * factor || b.bWrites > BURST_WRITES * factor) return b.bReset;
  if (b.reads > READS * factor || b.writes > WRITES * factor) return b.reset;
  return 0;
}

function tooMany(resetAt: number, now: number) {
  const retry = Math.max(1, Math.ceil((resetAt - now) / 1000));
  return new NextResponse("طلبات كتير جداً في وقت قصير — استنى لحظات وحاول تاني.", {
    status: 429,
    headers: { "Retry-After": String(retry), "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" },
  });
}

export function proxy(req: NextRequest) {
  const now = Date.now();
  if (buckets.size > MAX_TRACKED) buckets.clear();
  const ip = clientIp(req);
  const isWrite = req.method !== "GET" && req.method !== "HEAD";

  // 1) per-IP ceiling for everything
  const ipB = bucketFor(`ip:${ip}`, now);
  count(ipB, isWrite);
  const ipOver = over(ipB, IP_CEILING);
  if (ipOver) return tooMany(ipOver, now);

  // 2) auth pages: bounded writes per IP (their own lockout handles password guessing)
  if (AUTH_PATHS.test(req.nextUrl.pathname)) {
    if (isWrite) {
      const a = bucketFor(`auth:${ip}`, now);
      count(a, true);
      if (a.writes > AUTH_WRITES_PER_MIN) return tooMany(a.reset, now);
    }
    return forward(req);
  }

  // 3) router prefetches are cheap for real users — counted only against the IP ceiling above
  if (isPrefetch(req)) return forward(req);

  // 4) per-session budget for well-formed session tokens, per-IP budget for everyone else
  const raw = req.cookies.get("hirfa_session")?.value ?? "";
  const session = SESSION_RE.test(raw) ? raw : "";
  const b = bucketFor(session ? `s:${session.slice(0, 24)}` : `anon:${ip}`, now);
  count(b, isWrite);
  const limited = over(b, session ? 2 : 1);
  if (limited) return tooMany(limited, now);
  return forward(req);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|images/|brand/|fonts/|favicon|icon-|apple-touch|manifest\\.webmanifest|sw\\.js|offline\\.html|robots\\.txt|sitemap\\.xml|api/health).*)",
  ],
};
