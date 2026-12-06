import { NextResponse } from "next/server";
import { loadImage, type CanvasRenderingContext2D, type Image } from "canvas";
import path from "node:path";
import { BRAND, createCanvas, registerBrandFonts, roundRect } from "@/lib/brand-canvas";
import { getCraftsmanBySlug } from "@/lib/data";
import { clientIpFromHeaders } from "@/lib/security";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

const RED_DARK = "#8f0408";
const PUBLIC_DIR = path.join(process.cwd(), "public");

let tilePromise: Promise<Image | null> | null = null;
function brandTile() {
  if (!tilePromise) {
    tilePromise = loadImage(path.join(PUBLIC_DIR, "brand", "icon-512.png")).catch(() => null);
  }
  return tilePromise;
}

/** Only inline images, files under /public, or the project's own storage host are loaded. */
async function loadAvatar(src: string) {
  if (!src) return null;
  try {
    if (src.startsWith("data:image/")) {
      return await loadImage(Buffer.from(src.split(",")[1] ?? "", "base64"));
    }
    if (src.startsWith("/")) {
      const file = path.normalize(path.join(PUBLIC_DIR, src));
      if (!file.startsWith(PUBLIC_DIR + path.sep)) return null;
      return await loadImage(file);
    }
    const storage = process.env.SUPABASE_URL ? new URL(process.env.SUPABASE_URL).origin : "";
    if (!storage || new URL(src).origin !== storage) return null;
    const res = await fetch(src, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;
    return await loadImage(Buffer.from(await res.arrayBuffer()));
  } catch {
    return null;
  }
}

function fitFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  family: string,
  startPx: number,
  minPx: number,
  maxWidth: number,
) {
  let px = startPx;
  ctx.font = `700 ${px}px "${family}"`;
  while (px > minPx && ctx.measureText(text).width > maxWidth) {
    px -= 2;
    ctx.font = `700 ${px}px "${family}"`;
  }
}

function ellipsize(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  let value = text;
  while (value.length > 4 && ctx.measureText(value).width > maxWidth) value = value.slice(0, -1);
  return value === text ? text : `${value.trimEnd()}…`;
}

/** Per-craftsman Open Graph PNG (1200×630): photo, name, craft, city, rating and the site brand. */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const ip = clientIpFromHeaders(req.headers);
  if (!rateLimit(`og:${ip}`, 40, 60_000)) {
    return NextResponse.json({ error: "too many requests" }, { status: 429 });
  }
  const rawSlug = (await params).slug;
  let slug = rawSlug;
  try {
    slug = decodeURIComponent(rawSlug);
  } catch {
    /* keep the raw value */
  }
  const craftsman = await getCraftsmanBySlug(slug);
  if (!craftsman) return NextResponse.redirect(new URL("/brand/og-image.png", req.url), 302);

  registerBrandFonts();
  const W = 1200;
  const H = 630;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W - 120, 60, 40, W - 120, 60, 620);
  glow.addColorStop(0, "rgba(211,18,27,0.10)");
  glow.addColorStop(1, "rgba(211,18,27,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // photo panel
  const px0 = 56;
  const py0 = 48;
  const pw = 384;
  const ph = 446;
  const avatar = await loadAvatar(craftsman.avatarUrl);
  ctx.save();
  roundRect(ctx, px0, py0, pw, ph, 36);
  ctx.clip();
  if (avatar) {
    const scale = Math.max(pw / avatar.width, ph / avatar.height);
    ctx.drawImage(
      avatar,
      px0 + (pw - avatar.width * scale) / 2,
      py0 + (ph - avatar.height * scale) / 2,
      avatar.width * scale,
      avatar.height * scale,
    );
  } else {
    const fallback = ctx.createLinearGradient(px0, py0, px0 + pw, py0 + ph);
    fallback.addColorStop(0, BRAND.clay);
    fallback.addColorStop(1, RED_DARK);
    ctx.fillStyle = fallback;
    ctx.fillRect(px0, py0, pw, ph);
    ctx.fillStyle = "rgba(255,255,255,0.94)";
    ctx.font = `700 210px "ReemKufi"`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(craftsman.name.trim().slice(0, 1) || "ح", px0 + pw / 2, py0 + ph / 2);
  }
  ctx.restore();
  ctx.strokeStyle = "rgba(23,20,15,0.14)";
  ctx.lineWidth = 3;
  roundRect(ctx, px0, py0, pw, ph, 36);
  ctx.stroke();

  const rx = W - 64;
  const colWidth = rx - (px0 + pw) - 44;
  ctx.direction = "rtl";
  ctx.textAlign = "right";

  // brand row
  const mark = 76;
  const tile = await brandTile();
  if (tile) {
    ctx.drawImage(tile, rx - mark, 48, mark, mark);
    ctx.strokeStyle = "rgba(23,20,15,0.12)";
    ctx.lineWidth = 2;
    roundRect(ctx, rx - mark, 48, mark, mark, mark * 0.22);
    ctx.stroke();
  }
  ctx.textBaseline = "middle";
  ctx.fillStyle = BRAND.ink;
  ctx.font = `700 54px "ReemKufi"`;
  ctx.fillText(BRAND.word, rx - mark - 18, 48 + mark / 2 + 4);

  // craft + city
  ctx.textBaseline = "alphabetic";
  const place = craftsman.area ? `${craftsman.city} — ${craftsman.area}` : craftsman.city;
  const craftLine = `${craftsman.craft} • ${place}`;
  fitFont(ctx, craftLine, "TajawalBold", 30, 20, colWidth);
  ctx.fillStyle = BRAND.clay;
  ctx.fillText(craftLine, rx, 196);

  // name
  fitFont(ctx, craftsman.name, "ReemKufi", 68, 40, colWidth);
  ctx.fillStyle = BRAND.ink;
  ctx.fillText(ellipsize(ctx, craftsman.name, colWidth), rx, 278);

  // bio
  const bio = craftsman.bio || `${craftsman.craft} في ${craftsman.city}`;
  ctx.font = `700 27px "TajawalBold"`;
  ctx.fillStyle = "#57503f";
  ctx.fillText(ellipsize(ctx, bio, colWidth), rx, 332);

  // facts
  const chips: string[] = [];
  chips.push(
    craftsman.reviewsCount > 0
      ? `${(craftsman.ratingTenths / 10).toFixed(1)} ★ (${craftsman.reviewsCount} تقييم)`
      : "حساب جديد على المنصة",
  );
  if (craftsman.verified) chips.push("موثّق ✓");
  if (craftsman.yearsExperience > 0) chips.push(`خبرة ${craftsman.yearsExperience} سنة`);
  if (craftsman.jobsDone > 0) chips.push(`${craftsman.jobsDone} عمل مكتمل`);
  ctx.font = `700 24px "TajawalBold"`;
  let cx = rx;
  for (const chip of chips) {
    const w = ctx.measureText(chip).width + 38;
    if (cx - w < rx - colWidth) break;
    cx -= w;
    roundRect(ctx, cx, 366, w, 52, 26);
    ctx.fillStyle = "#fff5f5";
    ctx.fill();
    ctx.strokeStyle = "rgba(211,18,27,0.32)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = RED_DARK;
    ctx.textAlign = "center";
    ctx.fillText(chip, cx + w / 2, 401);
    ctx.textAlign = "right";
    cx -= 12;
  }

  // call-to-action band
  const band = ctx.createLinearGradient(0, 0, W, 0);
  band.addColorStop(0, RED_DARK);
  band.addColorStop(1, BRAND.clay);
  ctx.fillStyle = band;
  ctx.fillRect(0, 536, W, H - 536);
  ctx.textBaseline = "middle";
  const cta = "اطلب خدمته واستقبل عرض سعر على حِرفتي";
  fitFont(ctx, cta, "TajawalBold", 34, 22, 700);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(cta, rx, 585);
  ctx.textAlign = "left";
  ctx.font = `700 24px "TajawalBold"`;
  ctx.fillStyle = "rgba(255,255,255,0.82)";
  ctx.fillText("ملف الحرفي", 64, 585);

  const buffer = canvas.toBuffer("image/png");
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
