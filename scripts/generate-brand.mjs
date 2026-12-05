/* Generates the full PNG brand identity for حِرفتي using node-canvas (Pango
   shapes Arabic correctly). Run: node scripts/generate-brand.mjs */
import { createCanvas, registerFont, loadImage } from "canvas";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

registerFont(path.resolve("scripts/fonts/ReemKufi.ttf"), { family: "ReemKufi" });
registerFont(path.resolve("scripts/fonts/Tajawal-Bold.ttf"), { family: "TajawalBold" });

const INK = "#17140f";
const SAND = "#f7f2e8";
const CLAY = "#c8553d";
const CLAY2 = "#e0714c";
const GOLD = "#d99b3f";
const OUT = "public/brand";
mkdirSync(OUT, { recursive: true });

const WORD = "حِرفتي";

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/* Crafted shield & forged hammer mark drawn on a 24-unit grid. */
function drawHammer(ctx, x, y, size, stroke, lineWidth) {
  const u = size / 24;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth * u;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Duotone shield crest
  ctx.beginPath();
  ctx.moveTo(12 * u, 2.5 * u);
  ctx.lineTo(19.5 * u, 5.8 * u);
  ctx.lineTo(19.5 * u, 12.2 * u);
  ctx.quadraticCurveTo(19.5 * u, 18.5 * u, 12 * u, 21.2 * u);
  ctx.quadraticCurveTo(4.5 * u, 18.5 * u, 4.5 * u, 12.2 * u);
  ctx.lineTo(4.5 * u, 5.8 * u);
  ctx.closePath();
  ctx.fillStyle = "rgba(224, 113, 76, 0.22)";
  ctx.fill();

  // Handle
  ctx.beginPath();
  ctx.moveTo(6.2 * u, 18.2 * u);
  ctx.lineTo(13.2 * u, 11.2 * u);
  ctx.stroke();

  // Forged hammer head
  ctx.beginPath();
  ctx.moveTo(11 * u, 8.2 * u);
  ctx.lineTo(14.2 * u, 5 * u);
  ctx.lineTo(19 * u, 9.8 * u);
  ctx.lineTo(15.8 * u, 13 * u);
  ctx.closePath();
  ctx.fillStyle = CLAY2;
  ctx.fill();
  ctx.stroke();

  // Golden spark
  ctx.beginPath();
  ctx.arc(8.5 * u, 8.5 * u, 1.6 * u, 0, Math.PI * 2);
  ctx.fillStyle = GOLD;
  ctx.fill();

  ctx.restore();
}

function drawMark(ctx, x, y, size, { bg = INK, glyph = SAND, dot = CLAY } = {}) {
  roundRect(ctx, x, y, size, size, size * 0.26);
  ctx.fillStyle = bg;
  ctx.fill();
  drawHammer(ctx, x + size * 0.08, y + size * 0.08, size * 0.84, glyph, 2.0);
  // clay dot accent
  ctx.beginPath();
  ctx.arc(x + size * 0.14, y + size * 0.86, size * 0.09, 0, Math.PI * 2);
  ctx.fillStyle = dot;
  ctx.fill();
}

function measureWord(px, family = "ReemKufi", weight = 700) {
  const c = createCanvas(10, 10);
  const ctx = c.getContext("2d");
  ctx.font = `${weight} ${px}px "${family}"`;
  return ctx.measureText(WORD).width;
}

/* One single PNG containing mark + wordmark (RTL: mark on the right). */
function makeLogo(file, { height = 132, wordColor = INK, markBg = INK, markGlyph = SAND } = {}) {
  const mark = height;
  const px = Math.round(height * 0.82);
  const gap = Math.round(height * 0.22);
  const wordW = Math.ceil(measureWord(px)) + Math.round(height * 0.1);
  const pad = Math.round(height * 0.12);
  const width = mark + gap + wordW + pad * 2;
  const canvas = createCanvas(width, height + pad * 2);
  const ctx = canvas.getContext("2d");
  const y = pad;
  drawMark(ctx, width - pad - mark, y, mark, { bg: markBg, glyph: markGlyph });
  ctx.font = `700 ${px}px "ReemKufi"`;
  ctx.fillStyle = wordColor;
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.direction = "rtl";
  ctx.fillText(WORD, width - pad - mark - gap, y + mark * 0.54);
  writeFileSync(path.join(OUT, file), canvas.toBuffer("image/png"));
  console.log(file, width, height + pad * 2);
}

function makeIcon(file, size, { maskable = false } = {}) {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, size, size);
  const inner = maskable ? size * 0.62 : size * 0.78;
  const off = (size - inner) / 2;
  // subtle radial glow
  const g = ctx.createRadialGradient(size * 0.3, size * 0.25, 0, size * 0.3, size * 0.25, size * 0.9);
  g.addColorStop(0, "rgba(224,113,76,0.28)");
  g.addColorStop(1, "rgba(224,113,76,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  roundRect(ctx, off, off, inner, inner, inner * 0.24);
  ctx.fillStyle = "#241f18";
  ctx.fill();
  drawHammer(ctx, off + inner * 0.08, off + inner * 0.08, inner * 0.84, SAND, 2.2);
  ctx.beginPath();
  ctx.arc(off + inner * 0.06, off + inner * 0.98, inner * 0.13, 0, Math.PI * 2);
  ctx.fillStyle = CLAY;
  ctx.fill();
  writeFileSync(path.join(OUT, file), canvas.toBuffer("image/png"));
  console.log(file, size);
}

async function makeOg() {
  const W = 1200, H = 630;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = SAND;
  ctx.fillRect(0, 0, W, H);
  // dotted texture
  ctx.fillStyle = "rgba(23,20,15,0.10)";
  for (let y = 20; y < H; y += 26)
    for (let x = 20; x < W; x += 26) {
      ctx.beginPath();
      ctx.arc(x, y, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  // photo panel (left)
  const img = await loadImage(path.resolve("public/images/gallery/work-6.jpg"));
  const pw = 470, ph = H - 120, px0 = 60, py0 = 60;
  ctx.save();
  roundRect(ctx, px0, py0, pw, ph, 36);
  ctx.clip();
  const scale = Math.max(pw / img.width, ph / img.height);
  ctx.drawImage(img, px0 + (pw - img.width * scale) / 2, py0 + (ph - img.height * scale) / 2, img.width * scale, img.height * scale);
  const grad = ctx.createLinearGradient(0, py0 + ph * 0.45, 0, py0 + ph);
  grad.addColorStop(0, "rgba(23,20,15,0)");
  grad.addColorStop(1, "rgba(23,20,15,0.85)");
  ctx.fillStyle = grad;
  ctx.fillRect(px0, py0, pw, ph);
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  roundRect(ctx, px0, py0, pw, ph, 36);
  ctx.stroke();
  ctx.direction = "rtl";
  ctx.textAlign = "right";
  ctx.fillStyle = SAND;
  ctx.font = `700 26px "ReemKufi"`;
  ctx.fillText("موثّقون • تقييمات حقيقية", px0 + pw - 26, py0 + ph - 28);

  // right text block
  const rx = W - 70;
  const markSize = 120;
  const px = 108;
  const wordW = measureWord(px);
  drawMark(ctx, rx - markSize, 78, markSize);
  ctx.font = `700 ${px}px "ReemKufi"`;
  ctx.fillStyle = INK;
  ctx.textBaseline = "middle";
  ctx.fillText(WORD, rx - markSize - 26, 78 + markSize * 0.55);
  void wordW;

  ctx.textBaseline = "alphabetic";
  ctx.font = `700 52px "ReemKufi"`;
  ctx.fillStyle = INK;
  ctx.fillText("سوق ودليل الحرفيين في مصر", rx, 300);
  ctx.font = `500 26px "TajawalBold"`;
  ctx.fillStyle = "#57503f";
  ctx.fillText("حرفيين بالقرب منك • عروض أسعار • مقارنة • توثيق", rx, 356);

  // chips
  const chips = ["نجارة", "سباكة", "كهرباء", "تكييف", "دهان"];
  let cx = rx;
  ctx.font = `700 26px "TajawalBold"`;
  for (const chip of chips) {
    const w = ctx.measureText(chip).width + 44;
    cx -= w;
    roundRect(ctx, cx, 400, w, 52, 26);
    ctx.fillStyle = "#fffdf8";
    ctx.fill();
    ctx.strokeStyle = "rgba(23,20,15,0.2)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.textAlign = "center";
    ctx.fillText(chip, cx + w / 2, 435);
    ctx.textAlign = "right";
    cx -= 14;
  }
  // clay bar sized to its text
  ctx.font = `700 27px "TajawalBold"`;
  const barText = "اطلب خدمة واستقبل عروض أسعار خلال دقائق";
  const barW = Math.ceil(ctx.measureText(barText).width) + 72;
  roundRect(ctx, rx - barW, 500, barW, 62, 31);
  ctx.fillStyle = CLAY;
  ctx.fill();
  ctx.fillStyle = "#fff6f0";
  ctx.textAlign = "center";
  ctx.fillText(barText, rx - barW / 2, 540);
  writeFileSync(path.join(OUT, "og-image.png"), canvas.toBuffer("image/png"));
  console.log("og-image.png", W, H);
}

makeLogo("logo.png", { wordColor: INK, markBg: INK, markGlyph: SAND });
makeLogo("logo-light.png", { wordColor: SAND, markBg: SAND, markGlyph: INK });
makeIcon("icon-512.png", 512);
makeIcon("icon-192.png", 192);
makeIcon("icon-maskable-512.png", 512, { maskable: true });
makeIcon("apple-touch-icon.png", 180);
makeIcon("favicon-32.png", 32);
await makeOg();
console.log("brand done");
