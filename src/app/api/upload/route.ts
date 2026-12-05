import { NextResponse } from "next/server";
import { createCanvas, loadImage } from "canvas";
import { rateLimit } from "@/lib/rate-limit";
import { clientIpFromHeaders } from "@/lib/security";

export const runtime = "nodejs";

/**
 * Media upload endpoint with space-saving engineering:
 *  - server-side re-compression (max 1600px, JPEG q0.82) so DB/storage stay small;
 *  - when Supabase Storage is configured the object lives in `hirfa-media`
 *    and only a short public URL is stored in the DB;
 *  - otherwise a compressed inline data URL is returned (still small).
 */
export async function POST(request: Request) {
  const ip = clientIpFromHeaders(request.headers);
  if (!rateLimit(`upload:${ip}`, 20, 60_000)) {
    return NextResponse.json({ error: "محاولات كتير، حاول بعد دقيقة." }, { status: 429 });
  }

  let body: { dataUrl?: string; name?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "طلب غير صحيح" }, { status: 400 });
  }

  const dataUrl = String(body.dataUrl ?? "");
  const match = /^data:(image\/(jpeg|png|webp));base64,(.+)$/.exec(dataUrl);
  if (!match) return NextResponse.json({ error: "صيغة الصورة غير مدعومة" }, { status: 400 });
  let buffer: Buffer = Buffer.from(match[3], "base64");
  if (buffer.length > 4_000_000) {
    return NextResponse.json({ error: "الصورة أكبر من 4 ميجا" }, { status: 413 });
  }

  // Re-compress server-side to keep storage/DB small
  try {
    const img = await loadImage(buffer);
    const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    const canvas = createCanvas(w, h);
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0, w, h);
    buffer = canvas.toBuffer("image/jpeg", { quality: 0.82 });
  } catch {
    /* keep original if decode fails */
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json({
      url: `data:image/jpeg;base64,${buffer.toString("base64")}`,
      storage: "inline",
    });
  }

  const path = `uploads/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  try {
    await fetch(`${supabaseUrl}/storage/v1/bucket`, {
      method: "POST",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ id: "hirfa-media", name: "hirfa-media", public: true }),
    }).catch(() => undefined);

    const upload = await fetch(`${supabaseUrl}/storage/v1/object/hirfa-media/${path}`, {
      method: "POST",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": "image/jpeg",
        "x-upsert": "true",
      },
      body: new Uint8Array(buffer),
    });
    if (!upload.ok) throw new Error(`storage ${upload.status}`);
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
