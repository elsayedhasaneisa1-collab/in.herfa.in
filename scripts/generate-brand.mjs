/* يولّد كل أصول الهوية (الأيقونات + اللوجو + صورة Open Graph) من ملفّي الشعار.
 *
 * 1) ضع ملفاتك الأصلية هنا بنفس الأسماء (PNG مربع، يفضّل 1024px أو أكبر):
 *      public/brand/source/app-icon.png   ← أيقونة التطبيق (البيت والمفتاح والشاكوش)
 *      public/brand/source/emblem.png     ← شعار الحرفيين والمصافحة
 * 2) شغّل:  node scripts/generate-brand.mjs
 *
 * الناتج في public/brand: favicon-32, icon-192, icon-512, icon-maskable-512,
 * apple-touch-icon, logo, logo-light, emblem, og-image.
 */
import sharp from "sharp";
import { createCanvas, loadImage, registerFont } from "canvas";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const SRC = "public/brand/source";
const OUT = "public/brand";
const RED = "#d3121b";
const RED_DARK = "#8f0408";
const INK = "#17140f";
const SAND = "#f7f2e8";
const WORD = "حِرفتي";

mkdirSync(OUT, { recursive: true });
registerFont(path.resolve("public/fonts/ReemKufi.ttf"), { family: "ReemKufi" });
registerFont(path.resolve("public/fonts/Tajawal-Bold.ttf"), { family: "TajawalBold" });

/** Flatten on white and remove the empty margin/shadow around the artwork. */
async function trimmed(file) {
  const flat = sharp(path.join(SRC, file)).flatten({ background: "#ffffff" });
  try {
    return await flat.clone().trim({ threshold: 28 }).png().toBuffer();
  } catch {
    return flat.png().toBuffer();
  }
}

const iconArt = await trimmed("app-icon.png");
const emblemArt = await trimmed("emblem.png");

async function square(size) {
  return sharp(iconArt)
    .resize(size, size, { fit: "contain", background: "#ffffff" })
    .png()
    .toBuffer();
}

/** White rounded tile — used for favicons, PWA icons and the header logo. */
async function tile(size) {
  const radius = Math.round(size * 0.22);
  const mask = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${radius}" ry="${radius}"/></svg>`,
  );
  return sharp(await square(size))
    .ensureAlpha()
    .composite([{ input: mask, blend: "dest-in" }])
    .png()
    .toBuffer();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fitFont(ctx, text, family, startPx, minPx, maxWidth) {
  let px = startPx;
  ctx.font = `700 ${px}px "${family}"`;
  while (px > minPx && ctx.measureText(text).width > maxWidth) {
    px -= 2;
    ctx.font = `700 ${px}px "${family}"`;
  }
  return px;
}

async function logo(file, color) {
  const W = 930;
  const H = 328;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext("2d");
  const size = 272;
  const x = W - size - 10;
  const y = (H - size) / 2;
  ctx.drawImage(await loadImage(await tile(size)), x, y, size, size);
  ctx.strokeStyle = "rgba(23,20,15,0.12)";
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, size, size, size * 0.22);
  ctx.stroke();

  const right = x - 40;
  fitFont(ctx, WORD, "ReemKufi", 200, 90, right - 12);
  ctx.fillStyle = color;
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.direction = "rtl";
  ctx.fillText(WORD, right, H / 2 + 8);
  writeFileSync(path.join(OUT, file), canvas.toBuffer("image/png"));
}

async function ogImage() {
  const W = 1200;
  const H = 630;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(290, 280, 40, 290, 280, 480);
  glow.addColorStop(0, "rgba(211,18,27,0.13)");
  glow.addColorStop(1, "rgba(211,18,27,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "rgba(23,20,15,0.07)";
  for (let py = 24; py < 520; py += 28)
    for (let px = 600; px < W; px += 28) {
      ctx.beginPath();
      ctx.arc(px, py, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

  // emblem (multiply keeps the red artwork and drops its white background)
  const emblemSize = 462;
  const emblem = await loadImage(
    await sharp(emblemArt)
      .resize(emblemSize, emblemSize, { fit: "contain", background: "#ffffff" })
      .png()
      .toBuffer(),
  );
  ctx.globalCompositeOperation = "multiply";
  ctx.drawImage(emblem, 56, 40, emblemSize, emblemSize);
  ctx.globalCompositeOperation = "source-over";

  const rx = W - 64;
  const colWidth = rx - 560;
  ctx.direction = "rtl";
  ctx.textAlign = "right";

  // brand row
  const mark = 84;
  ctx.drawImage(await loadImage(await tile(mark * 2)), rx - mark, 52, mark, mark);
  ctx.strokeStyle = "rgba(23,20,15,0.12)";
  ctx.lineWidth = 2;
  roundRect(ctx, rx - mark, 52, mark, mark, mark * 0.22);
  ctx.stroke();
  ctx.textBaseline = "middle";
  ctx.fillStyle = INK;
  ctx.font = `700 62px "ReemKufi"`;
  ctx.fillText(WORD, rx - mark - 20, 52 + mark / 2 + 4);

  // headline
  ctx.textBaseline = "alphabetic";
  const line1 = "أقرب حرفي شاطر";
  const line2 = "بضغطة واحدة";
  fitFont(ctx, line1, "ReemKufi", 74, 48, colWidth);
  ctx.fillStyle = INK;
  ctx.fillText(line1, rx, 244);
  fitFont(ctx, line2, "ReemKufi", 74, 48, colWidth);
  ctx.fillStyle = RED;
  ctx.fillText(line2, rx, 332);

  const sub = "قارن الأسعار والتقييمات واطلب الخدمة من حرفيين قريبين منك";
  fitFont(ctx, sub, "TajawalBold", 28, 20, colWidth);
  ctx.fillStyle = "#57503f";
  ctx.fillText(sub, rx, 388);

  // chips
  ctx.font = `700 24px "TajawalBold"`;
  let cx = rx;
  for (const chip of ["حرفيين بالقرب منك", "عروض أسعار", "تقييمات حقيقية"]) {
    const w = ctx.measureText(chip).width + 40;
    if (cx - w < 560) break;
    cx -= w;
    roundRect(ctx, cx, 420, w, 52, 26);
    ctx.fillStyle = "#fff5f5";
    ctx.fill();
    ctx.strokeStyle = "rgba(211,18,27,0.35)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = RED_DARK;
    ctx.textAlign = "center";
    ctx.fillText(chip, cx + w / 2, 455);
    ctx.textAlign = "right";
    cx -= 12;
  }

  // call-to-action band
  const band = ctx.createLinearGradient(0, 0, W, 0);
  band.addColorStop(0, RED_DARK);
  band.addColorStop(1, RED);
  ctx.fillStyle = band;
  ctx.fillRect(0, 536, W, H - 536);
  ctx.textBaseline = "middle";
  const cta = "اطلب خدمة واستقبل عروض الأسعار خلال دقائق";
  fitFont(ctx, cta, "TajawalBold", 34, 22, 640);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(cta, rx, 585);
  const crafts = "سباكة • كهرباء • نجارة • تكييف • دهانات";
  fitFont(ctx, crafts, "TajawalBold", 24, 16, 380);
  ctx.fillStyle = "rgba(255,255,255,0.82)";
  ctx.textAlign = "left";
  ctx.fillText(crafts, 64, 585);

  writeFileSync(path.join(OUT, "og-image.png"), canvas.toBuffer("image/png"));
}

writeFileSync(path.join(OUT, "favicon-32.png"), await tile(32));
writeFileSync(path.join(OUT, "icon-192.png"), await tile(192));
writeFileSync(path.join(OUT, "icon-512.png"), await tile(512));
writeFileSync(path.join(OUT, "apple-touch-icon.png"), await square(180));
writeFileSync(
  path.join(OUT, "icon-maskable-512.png"),
  await sharp({ create: { width: 512, height: 512, channels: 3, background: "#ffffff" } })
    .composite([{ input: await square(400), gravity: "centre" }])
    .png()
    .toBuffer(),
);
writeFileSync(
  path.join(OUT, "emblem.png"),
  await sharp(emblemArt).resize(640, 640, { fit: "contain", background: "#ffffff" }).png().toBuffer(),
);
await logo("logo.png", INK);
await logo("logo-light.png", SAND);
await ogImage();
console.log("brand assets written to", OUT);
