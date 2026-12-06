import { readPublicPortrait } from "@/lib/public-portrait";
import brand from "@/config/brand.json";
import { NextResponse } from "next/server";
import { createCanvas, loadImage, type CanvasRenderingContext2D } from "canvas";
import path from "node:path";
import fs from "node:fs/promises";
import sharp from "sharp";
import { registerBrandFonts } from "@/lib/brand-canvas";
import { getCraftsmanBySlug } from "@/lib/data";
import { clientIpFromHeaders } from "@/lib/security";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const root = path.join(process.cwd(), "public");
// Only decode bounded, first-party raster images. No fetching arbitrary avatar URLs.
async function portrait(src: string) {
  let bytes: Buffer | undefined;
  try {
    if (
      /^data:image\/(?:png|jpeg|webp);base64,/.test(src) &&
      src.length <= 4_200_000
    )
      bytes = Buffer.from(src.split(",")[1], "base64");
    else if (
      /^\/(?:images|uploads)\/[\w/.-]+\.(?:png|jpe?g|webp)$/i.test(src) &&
      !src.includes("..")
    ) {
      const filename = path.resolve(root, "." + src);
      if (!filename.startsWith(root + path.sep)) return null;
      const stat = await fs.stat(filename);
      if (stat.size <= 3_000_000) bytes = await fs.readFile(filename);
    } else if(src.startsWith("https://")) bytes=await readPublicPortrait(src);
    return bytes
      ? await loadImage(
          await sharp(bytes, { limitInputPixels: 18_000_000 })
            .rotate()
            .resize(520, 630, { fit: "cover", position: "attention" })
            .png()
            .toBuffer(),
        )
      : null;
  } catch {
    return null;
  }
}
function fit(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const chars = Array.from(text.slice(0, 240));
  if (ctx.measureText(chars.join("")).width <= max) return chars.join("");
  while (chars.length && ctx.measureText(chars.join("") + "…").width > max)
    chars.pop();
  return chars.join("") + "…";
}
export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  if (!rateLimit(`og:${clientIpFromHeaders(req.headers)}`, 80, 60_000))
    return new Response(null, { status: 429 });
  const { slug } = await params;
  const person = await getCraftsmanBySlug(slug);
  if (!person)
    return new Response(null, {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    });
  registerBrandFonts();
  const canvas = createCanvas(1200, 630),
    ctx = canvas.getContext("2d");
  const [avatar, logo] = await Promise.all([
    portrait(person.avatarUrl),
    loadImage(path.join(root, brand.appIcon)),
  ]);
  ctx.fillStyle = "#faf8f4";
  ctx.fillRect(0, 0, 1200, 630);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(506, 0);
  ctx.lineTo(444, 630);
  ctx.lineTo(0, 630);
  ctx.closePath();
  ctx.clip();
  if (avatar) ctx.drawImage(avatar, 0, 0, 520, 630);
  else {
    ctx.fillStyle = "#eee6e0";
    ctx.fillRect(0, 0, 510, 630);
    const community = await loadImage(path.join(root, brand.emblem));
    ctx.drawImage(community, 60, 142, 340, 340);
  }
  const fade = ctx.createLinearGradient(0, 400, 0, 630);
  fade.addColorStop(0, "#211b1600");
  fade.addColorStop(1, "#211b16bb");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 520, 630);
  ctx.restore();
  ctx.strokeStyle = "#d52531";
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(507, 0);
  ctx.lineTo(444, 630);
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.direction = "ltr";
  ctx.font = "bold 16px sans-serif";
  ctx.fillText("HIRFATI   /   CRAFT PROFILE", 32, 594);
  ctx.drawImage(logo, 1049, 43, 84, 84);
  ctx.direction = "rtl";
  ctx.textAlign = "right";
  ctx.font = "bold 54px ReemKufi";
  ctx.fillStyle = "#242426";
  ctx.fillText("حِرفتي", 1028, 112);
  ctx.font = "25px TajawalBold";
  ctx.fillStyle = "#c82530";
  ctx.fillText("من دليل أصحاب الصنعة", 1135, 194);
  ctx.font = "bold 62px TajawalBold";
  ctx.fillStyle = "#252527";
  ctx.fillText(fit(ctx, person.name, 567), 1135, 290);
  ctx.font = "bold 35px TajawalBold";
  ctx.fillStyle = "#c82530";
  ctx.fillText(fit(ctx, `${person.craft}  ·  ${person.city}`, 560), 1135, 354);
  ctx.font = "26px TajawalBold";
  ctx.fillStyle = "#686763";
  ctx.fillText(
    fit(ctx, person.bio || "تعرّف على خدماتي وشوف أعمالي على حِرفتي.", 555),
    1135,
    419,
  );
  const facts = [
    person.yearsExperience > 0 ? `${person.yearsExperience} سنة خبرة` : "",
    person.reviewsCount > 0
      ? `${(person.ratingTenths / 10).toFixed(1)} ★  (${person.reviewsCount} تقييم)`
      : "",
    person.verified ? "هوية موثّقة" : "",
  ].filter(Boolean);
  ctx.font = "22px TajawalBold";
  ctx.fillStyle = "#49494b";
  ctx.fillText(fit(ctx, facts.join("    /    "), 560), 1135, 481);
  ctx.fillStyle = "#ddd9d1";
  ctx.fillRect(522, 524, 613, 1);
  ctx.font = "bold 26px TajawalBold";
  ctx.fillStyle = "#28282a";
  ctx.fillText("شاهد الملف والأعمال على حِرفتي", 1135, 578);
  return new NextResponse(new Uint8Array(canvas.toBuffer("image/png")), {
    headers: {
      "Content-Type": "image/png",
      // CDN keeps share images for a day (re-rendered in the background) → no canvas/DB work per crawler
      "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
