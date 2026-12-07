import { NextResponse } from "next/server";
import sharp from "sharp";
import { db } from "@/db";
import { mediaUploads } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { logSecurityEvent } from "@/lib/audit";
import { rateLimit } from "@/lib/rate-limit";
import { consumeQuota } from "@/lib/limits";
import { and, eq } from "drizzle-orm";
import { craftsmen, plans } from "@/db/schema";
import { clientIpFromHeaders, isSameOrigin, SAFE_ERRORS } from "@/lib/security";
import { putObject, storageDriver } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 6_000_000; // raw upload cap (before decoding)
const MAX_DIM = 1600; // full image
const THUMB_DIM = 480; // grid thumbnail
const INLINE_MAX = 160_000; // last-resort inline fallback must stay tiny (protects the DB)

sharp.cache(false); // keep memory flat under load
sharp.concurrency(1);

/**
 * Signed-in image upload:
 *  - same-origin + session + rate limit, size cap before decoding
 *  - server re-encodes with sharp → WebP, strips EXIF/GPS, resizes, makes a thumbnail
 *  - stores the files in Cloudflare R2 (or Supabase Storage) and saves ONLY the URL in media_uploads
 */
export async function POST(request: Request) {
  const ip = clientIpFromHeaders(request.headers);
  if (!isSameOrigin(request)) {
    await logSecurityEvent({ type: "upload.rejected", severity: "warning", path: "/api/upload", message: "cross-site origin", ip });
    return NextResponse.json({ error: SAFE_ERRORS.forbidden }, { status: 403 });
  }
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: SAFE_ERRORS.unauthorized }, { status: 401 });
  // Daily quota from the subscription plan (resource protection, not just burst limiting).
  const [planRow] = await db
    .select({ daily: plans.monthlyUploads })
    .from(craftsmen)
    .leftJoin(plans, eq(plans.id, craftsmen.planId))
    .where(and(eq(craftsmen.userId, user.id)))
    .limit(1);
  const quota = await consumeQuota("uploads", user.id, Math.max(5, planRow?.daily ?? 40));
  if (!quota.allowed) {
    await logSecurityEvent({
      type: "ratelimit",
      severity: "warning",
      userId: user.id,
      path: "/api/upload",
      message: "daily upload quota reached",
      ip,
    });
    return NextResponse.json(
      { error: `وصلت لحد رفع الصور اليومي (${quota.limit}). جرّب تاني بكره أو رقّي باقتك.` },
      { status: 429, headers: { "Retry-After": "3600" } },
    );
  }
  if (!rateLimit(`upload:${user.id}:${ip}`, 20, 60_000)) {
    await logSecurityEvent({ type: "ratelimit", severity: "warning", userId: user.id, path: "/api/upload", message: "upload rate limit", ip });
    return NextResponse.json({ error: SAFE_ERRORS.rate }, { status: 429 });
  }

  let body: { dataUrl?: string };
  try {
    body = (await request.json()) as { dataUrl?: string };
  } catch {
    return NextResponse.json({ error: SAFE_ERRORS.invalid }, { status: 400 });
  }
  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(body.dataUrl ?? ""));
  if (!match) {
    return NextResponse.json({ error: "الصيغة غير مدعومة — استخدم JPG أو PNG أو WebP." }, { status: 415 });
  }
  const raw = Buffer.from(match[2], "base64");
  if (raw.length > MAX_BYTES) {
    return NextResponse.json({ error: "الصورة كبيرة جداً — الحد 6 ميجا." }, { status: 413 });
  }

  let full: Buffer, thumb: Buffer, width = 0, height = 0;
  try {
    const input = sharp(raw, { failOn: "error", limitInputPixels: 50_000_000 }).rotate(); // honour EXIF orientation, then drop metadata
    const meta = await input.metadata();
    if (!meta.width || !meta.height) throw new Error("no size");
    const out = await input
      .clone()
      .resize({ width: MAX_DIM, height: MAX_DIM, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 78, effort: 4 })
      .toBuffer({ resolveWithObject: true });
    full = out.data;
    width = out.info.width;
    height = out.info.height;
    thumb = await input
      .clone()
      .resize({ width: THUMB_DIM, height: THUMB_DIM, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 72, effort: 4 })
      .toBuffer();
  } catch {
    await logSecurityEvent({ type: "upload.rejected", severity: "warning", userId: user.id, path: "/api/upload", message: "image decode failed" });
    return NextResponse.json({ error: SAFE_ERRORS.invalid }, { status: 400 });
  }

  const driver = storageDriver();
  if (driver === "none") {
    // No object storage yet: allow only a tiny inline image so the DB never bloats.
    const tiny = await sharp(full).resize({ width: 720, height: 720, fit: "inside" }).webp({ quality: 60 }).toBuffer();
    if (tiny.length > INLINE_MAX) {
      return NextResponse.json(
        { error: "تخزين الصور غير مُفعّل بعد. يرجى من مالك المنصة إضافة مفاتيح Cloudflare R2." },
        { status: 503 },
      );
    }
    return NextResponse.json({ url: `data:image/webp;base64,${tiny.toString("base64")}`, storage: "inline" });
  }

  const now = new Date();
  const id = `${user.id}-${now.getTime()}-${crypto.randomUUID()}`;
  const folder = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  const key = `uploads/${folder}/${id}.webp`;
  const thumbKey = `thumbs/${folder}/${id}.webp`;
  try {
    const [main, small] = await Promise.all([
      putObject(key, full, "image/webp"),
      putObject(thumbKey, thumb, "image/webp"),
    ]);
    // Persist only the URL (never bytes). Failure here must not lose the upload.
    await db
      .insert(mediaUploads)
      .values({
        url: main.url,
        thumbnailUrl: small.url,
        storageKey: key,
        storage: main.driver,
        mime: "image/webp",
        bytes: full.length,
        width,
        height,
        uploaderUserId: user.id,
      })
      .catch((error) => console.error("[upload] media_uploads insert failed:", (error as Error).message));
    return NextResponse.json({ url: main.url, thumbnailUrl: small.url, width, height, bytes: full.length, storage: main.driver });
  } catch (error) {
    console.error("[upload] storage failed:", (error as Error).message);
    return NextResponse.json({ error: "تعذّر رفع الصورة الآن — حاول مرة تانية بعد لحظات." }, { status: 502 });
  }
}
