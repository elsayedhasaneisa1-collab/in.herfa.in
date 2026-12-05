import { NextResponse } from "next/server";
import { loadImage } from "canvas";
import path from "node:path";
import {
  BRAND,
  createCanvas,
  dottedBackground,
  drawMark,
  drawWordmark,
  registerBrandFonts,
  roundRect,
} from "@/lib/brand-canvas";
import { getCraftsmanBySlug } from "@/lib/data";
import { contrastText, clientIpFromHeaders } from "@/lib/security";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

async function loadAvatar(src: string) {
  if (!src) return null;
  try {
    if (src.startsWith("data:")) {
      return await loadImage(Buffer.from(src.split(",")[1] ?? "", "base64"));
    }
    if (src.startsWith("/")) {
      return await loadImage(path.join(process.cwd(), "public", src));
    }
    const res = await fetch(src);
    if (!res.ok) return null;
    return await loadImage(Buffer.from(await res.arrayBuffer()));
  } catch {
    return null;
  }
}

/** Distinct per-craftsman Open Graph PNG: his photo, name, craft, rating + site logo. */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const ip = clientIpFromHeaders(req.headers);
  if (!rateLimit(`og:${ip}`, 40, 60_000)) {
    return NextResponse.json({ error: "too many requests" }, { status: 429 });
  }
  const { slug } = await params;
  const craftsman = await getCraftsmanBySlug(slug);
  if (!craftsman) return NextResponse.json({ error: "not found" }, { status: 404 });

  registerBrandFonts();
  const W = 1200;
  const H = 630;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext("2d");
  dottedBackground(ctx, W, H);

  // left: craftsman photo panel
  const pw = 430;
  const ph = H - 120;
  const px0 = 60;
  const py0 = 60;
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
    ctx.fillStyle = BRAND.ink;
    ctx.fillRect(px0, py0, pw, ph);
  }
  const grad = ctx.createLinearGradient(0, py0 + ph * 0.5, 0, py0 + ph);
  grad.addColorStop(0, "rgba(23,20,15,0)");
  grad.addColorStop(1, "rgba(23,20,15,0.88)");
  ctx.fillStyle = grad;
  ctx.fillRect(px0, py0, pw, ph);
  ctx.restore();
  ctx.strokeStyle = BRAND.ink;
  ctx.lineWidth = 4;
  roundRect(ctx, px0, py0, pw, ph, 36);
  ctx.stroke();
  ctx.direction = "rtl";
  ctx.textAlign = "right";
  ctx.fillStyle = BRAND.sand;
  ctx.font = `700 26px "ReemKufi"`;
  ctx.fillText(`${craftsman.craft} • ${craftsman.city}`, px0 + pw - 26, py0 + ph - 28);

  // right: brand + name + rating
  const rx = W - 70;
  const markSize = 96;
  drawMark(ctx, rx - markSize, 70, markSize);
  drawWordmark(ctx, rx - markSize - 22, 70 + markSize * 0.55, 84, BRAND.ink);

  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = BRAND.ink;
  ctx.font = `700 62px "ReemKufi"`;
  const maxNameW = rx - (px0 + pw) - 40;
  let name = craftsman.name;
  while (name.length > 6 && ctx.measureText(name).width > maxNameW) {
    name = name.slice(0, -2);
  }
  if (name !== craftsman.name) name = name.trimEnd() + "…";
  ctx.fillText(name, rx, 268);

  ctx.font = `500 28px "TajawalBold"`;
  ctx.fillStyle = "#57503f";
  // fit bio within the right column so it never overlaps the photo panel
  const maxBioW = rx - (px0 + pw) - 40;
  let bio = craftsman.bio;
  while (bio.length > 8 && ctx.measureText(bio).width > maxBioW) {
    bio = bio.slice(0, -2);
  }
  if (bio !== craftsman.bio) bio = bio.trimEnd() + "…";
  ctx.fillText(bio, rx, 322);

  // rating + verified chips
  let cx = rx;
  ctx.font = `700 26px "TajawalBold"`;
  const chips = [
    `${(craftsman.ratingTenths / 10).toFixed(1)} ★ (${craftsman.reviewsCount} تقييم)`,
    `${craftsman.jobsDone} عمل مكتمل`,
  ];
  if (craftsman.verified) chips.push("موثّق ✓");
  for (const chip of chips) {
    const w = ctx.measureText(chip).width + 40;
    cx -= w;
    roundRect(ctx, cx, 356, w, 50, 25);
    ctx.fillStyle = "#fffdf8";
    ctx.fill();
    ctx.strokeStyle = "rgba(23,20,15,0.2)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = BRAND.ink;
    ctx.textAlign = "center";
    ctx.fillText(chip, cx + w / 2, 389);
    ctx.textAlign = "right";
    cx -= 12;
  }

  // plan / VIP badge with readable contrast
  if (craftsman.planBadge || craftsman.planName) {
    const label = craftsman.planBadge || craftsman.planName;
    ctx.font = `700 26px "TajawalBold"`;
    const w = ctx.measureText(label).width + 44;
    roundRect(ctx, rx - w, 430, w, 50, 25);
    ctx.fillStyle = craftsman.planAccent;
    ctx.fill();
    ctx.fillStyle = contrastText(craftsman.planAccent);
    ctx.textAlign = "center";
    ctx.fillText(label, rx - w / 2, 463);
    ctx.textAlign = "right";
  }

  // clay CTA bar
  ctx.font = `700 27px "TajawalBold"`;
  const barText = "اطلب خدمته واستقبل عرض سعر على حِرفتي";
  const maxBarW = rx - (px0 + pw) - 36;
  const barW = Math.min(Math.ceil(ctx.measureText(barText).width) + 72, maxBarW);
  roundRect(ctx, rx - barW, 510, barW, 62, 31);
  ctx.fillStyle = BRAND.clay;
  ctx.fill();
  ctx.fillStyle = "#fff6f0";
  ctx.textAlign = "center";
  ctx.fillText(barText, rx - barW / 2, 550);

  const buffer = canvas.toBuffer("image/png");
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
