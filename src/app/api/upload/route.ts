import { NextResponse } from "next/server";
import { createCanvas, loadImage } from "canvas";
import { getCurrentUser } from "@/lib/auth";
import { logSecurityEvent } from "@/lib/audit";
import { rateLimit } from "@/lib/rate-limit";
import { clientIpFromHeaders, isSameOrigin, SAFE_ERRORS } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 4_000_000;
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/**
 * Signed-in media upload with server-side re-compression.
 *  - refuses unauthenticated callers, cross-site origins and non-image payloads
 *  - caps size before decoding (memory safety)
 *  - generates random, non-guessable object names (never the client filename)
 */
export async function POST(request: Request) {
  const ip = clientIpFromHeaders(request.headers);
  if (!isSameOrigin(request)) {
    await logSecurityEvent({ type: "upload.rejected", severity: "warning", path: "/api/upload", message: "cross-site origin", ip });
    return NextResponse.json({ error: SAFE_ERRORS.forbidden }, { status: 403 });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: SAFE_ERRORS.unauthorized }, { status: 401 });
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

  const dataUrl = String(body.dataUrl ?? "");
  const match = /^data:(image\/(jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) {
    await logSecurityEvent({
      type: "upload.rejected",
      severity: "warning",
      userId: user.id,
      path: "/api/upload",
      message: "unsupported file type",
    });
    return NextResponse.json({ error: "الصيغة غير مدعومة — استخدم JPG أو PNG." }, { status: 415 });
  }

  let buffer: Buffer = Buffer.from(match[3], "base64");
  if (buffer.length > MAX_BYTES) {
    await logSecurityEvent({
      type: "upload.rejected",
      severity: "warning",
      userId: user.id,
      path: "/api/upload",
      message: "file too large",
      meta: { bytes: buffer.length },
    });
    return NextResponse.json({ error: "الصورة أكبر من 4 ميجا." }, { status: 413 });
  }

  try {
    const img = await loadImage(buffer);
    if (!img.width || !img.height || img.width > 12_000 || img.height > 12_000) {
      return NextResponse.json({ error: SAFE_ERRORS.invalid }, { status: 400 });
    }
    const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    const canvas = createCanvas(w, h);
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0, w, h);
    buffer = canvas.toBuffer("image/jpeg", { quality: 0.82 });
  } catch {
    await logSecurityEvent({
      type: "upload.rejected",
      severity: "warning",
      userId: user.id,
      path: "/api/upload",
      message: "image decode failed",
    });
    return NextResponse.json({ error: SAFE_ERRORS.invalid }, { status: 400 });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json({
      url: `data:image/jpeg;base64,${buffer.toString("base64")}`,
      storage: "inline",
    });
  }

  const safeName = `${user.id}-${Date.now()}-${crypto.randomUUID()}.${EXT["image/jpeg"]}`;
  const path = `uploads/${safeName}`;
  try {
    await fetch(`${supabaseUrl}/storage/v1/bucket`, {
      method: "POST",
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ id: "hirfa-media", name: "hirfa-media", public: true }),
    }).catch(() => undefined);

    const upload = await fetch(`${supabaseUrl}/storage/v1/object/hirfa-media/${path}`, {
      method: "POST",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": "image/jpeg",
        "x-upsert": "false",
      },
      body: new Uint8Array(buffer),
    });
    if (!upload.ok) throw new Error("storage");
    return NextResponse.json({
      url: `${supabaseUrl}/storage/v1/object/public/hirfa-media/${path}`,
      storage: "supabase",
    });
  } catch {
    return NextResponse.json({
      url: `data:image/jpeg;base64,${buffer.toString("base64")}`,
      storage: "inline",
    });
  }
}
