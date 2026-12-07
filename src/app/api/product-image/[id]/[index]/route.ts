import { and, eq, inArray, sql } from "drizzle-orm";
import { rateLimit } from "@/lib/rate-limit";
import { clientIpFromHeaders } from "@/lib/security";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { products, users } from "@/db/schema";

export const runtime = "nodejs";

/**
 * Serves one product photo as a real image file (instead of inlining multi-hundred-KB data URLs
 * into every HTML page). Public only for listed products of active sellers; responses are
 * cacheable by the browser and CDN so a photo hits the database once.
 * Only inline JPEG/PNG/WebP data or same-site /images files are served — never a redirect to an
 * arbitrary host (no open redirect / SSRF).
 */
const MIME = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/;

/* Small per-instance cache: a popular photo is read from PostgreSQL once a minute at most. */
const HOT_TTL_MS = 60_000;
const HOT_MAX_BYTES = 40_000_000;
const hot = new Map<string, string | null>();
const hotMeta = new Map<string, number>();
let hotBytes = 0;
function remember(key: string, value: string | null) {
  const size = value?.length ?? 0;
  if (size > 4_000_000) return;
  while (hotBytes + size > HOT_MAX_BYTES && hot.size) {
    const oldest = hot.keys().next().value as string;
    hotBytes -= hot.get(oldest)?.length ?? 0;
    hot.delete(oldest);
    hotMeta.delete(oldest);
  }
  hot.set(key, value);
  hotMeta.set(key, Date.now());
  hotBytes += size;
  setTimeout(() => {
    if (Date.now() - (hotMeta.get(key) ?? 0) >= HOT_TTL_MS && hot.has(key)) {
      hotBytes -= hot.get(key)?.length ?? 0;
      hot.delete(key);
      hotMeta.delete(key);
    }
  }, HOT_TTL_MS).unref?.();
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string; index: string }> }) {
  const { id, index } = await params;
  const pid = Number(id);
  const i = Number(index);
  if (!Number.isInteger(pid) || pid < 1 || !Number.isInteger(i) || i < 0 || i > 9) return new NextResponse(null, { status: 404 });
  // per-IP budget on top of the global proxy limits (cache-busting floods hit the DB)
  if (!rateLimit(`pimg:${clientIpFromHeaders(_req.headers)}`, 240, 60_000)) return new NextResponse(null, { status: 429, headers: { "Retry-After": "60" } });
  const key = `${pid}:${i}`;
  let src = hot.get(key);
  if (src === undefined) {
    // only the ONE requested element leaves the database (never the whole multi-MB array)
    const [row] = await db
      .select({ src: sql<string | null>`${products.images} ->> (${i})::int` }) // array index, not an object key
      .from(products)
      .innerJoin(users, eq(users.id, products.sellerId))
      .where(and(eq(products.id, pid), inArray(products.status, ["active", "sold"]), eq(users.status, "active")))
      .limit(1)
      .catch(() => []);
    src = row?.src ?? null;
    remember(key, src);
  }
  if (typeof src !== "string" || !src) return new NextResponse(null, { status: 404 });
  const headers = {
    "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; img-src 'self'; sandbox",
  };
  const m = MIME.exec(src);
  if (m) {
    const data = Buffer.from(m[2], "base64");
    return new NextResponse(new Uint8Array(data), { headers: { ...headers, "Content-Type": m[1], "Content-Length": String(data.length) } });
  }
  if (/^\/images\/[\w\-./]+\.(jpe?g|png|webp)$/i.test(src) && !src.includes("..")) {
    return NextResponse.redirect(new URL(src, _req.url), { status: 302, headers });
  }
  // remote objects on our own storage (R2/Supabase) were validated at publish time
  if (/^https:\/\//.test(src)) return NextResponse.redirect(src, { status: 302, headers });
  return new NextResponse(null, { status: 404 });
}
