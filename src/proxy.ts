import { NextResponse, type NextRequest } from "next/server";

/**
 * Supabase shield (runs before every page / API / server action).
 * A per-IP sliding budget stops scrapers and floods before they reach PostgreSQL.
 * Budgets are generous for real users (mobile carriers share IPs) and configurable:
 *   RATE_LIMIT_PER_MIN (default 600 reads), RATE_LIMIT_WRITES_PER_MIN (default 90 writes).
 * Static assets, images, the service worker and the health check are excluded via `matcher`.
 */
const WINDOW_MS = 60_000;
const READS = Math.max(60, Number(process.env.RATE_LIMIT_PER_MIN ?? 600) || 600);
const WRITES = Math.max(20, Number(process.env.RATE_LIMIT_WRITES_PER_MIN ?? 90) || 90);
const MAX_TRACKED = 50_000;

type Bucket = { reads: number; writes: number; reset: number };
const buckets = new Map<string, Bucket>();

function clientIp(req: NextRequest) {
  return (
    req.headers.get("x-real-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "local"
  ).slice(0, 64);
}

export function proxy(req: NextRequest) {
  const now = Date.now();
  if (buckets.size > MAX_TRACKED) buckets.clear();
  const ip = clientIp(req);
  let b = buckets.get(ip);
  if (!b || now > b.reset) {
    b = { reads: 0, writes: 0, reset: now + WINDOW_MS };
    buckets.set(ip, b);
  }
  const isWrite = req.method !== "GET" && req.method !== "HEAD";
  if (isWrite) b.writes += 1;
  else b.reads += 1;

  if (b.reads > READS || b.writes > WRITES) {
    const retry = Math.max(1, Math.ceil((b.reset - now) / 1000));
    return new NextResponse("طلبات كتير جداً من نفس الجهاز — استنى لحظات وحاول تاني.", {
      status: 429,
      headers: {
        "Retry-After": String(retry),
        "Cache-Control": "no-store",
        "Content-Type": "text/plain; charset=utf-8",
      },
    });
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|images/|brand/|fonts/|favicon|icon-|apple-touch|manifest\\.webmanifest|sw\\.js|offline\\.html|robots\\.txt|sitemap\\.xml|api/health).*)",
  ],
};
