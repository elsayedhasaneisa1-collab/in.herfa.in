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

/* Crossed hammer + wrench mark on the 24-unit grid (mirrors brand-canvas.ts). */
function drawTools(ctx, x, y, size, stroke, lineWidth) {
  const u = size / 24;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = stroke;
  ctx.fillStyle = stroke;
  ctx.lineWidth = lineWidth * u;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // wrench: open jaw (top-left), shaft, box end (bottom-right)
  ctx.beginPath();
  ctx.arc(6.6 * u, 6.6 * u, 2.7 * u, Math.PI * 0.78, Math.PI * 2.22);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(8.6 * u, 8.6 * u);
  ctx.lineTo(15.6 * u, 15.6 * u);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(16.8 * u, 16.8 * u, 2.1 * u, 0, Math.PI * 2);
  ctx.stroke();

  // hammer: shaft + solid head
  ctx.beginPath();
  ctx.moveTo(6.2 * u, 18.6 * u);
  ctx.lineTo(12.4 * u, 12.4 * u);
  ctx.stroke();
  ctx.save();
  ctx.translate(15.1 * u, 8.6 * u);
  ctx.rotate(-Math.PI / 4);
  const hw = 4.15 * u;
  const hh = 2.15 * u;
  ctx.beginPath();
  ctx.moveTo(-hw + 1.1 * u, -hh);
  ctx.arcTo(-hw, -hh, -hw, -hh + 1.1 * u, 1.1 * u);
  ctx.lineTo(-hw, hh - 1.1 * u);
  ctx.arcTo(-hw, hh, -hw + 1.1 * u, hh, 1.1 * u);
  ctx.lineTo(hw - 1.1 * u, hh);
  ctx.arcTo(hw, hh, hw, hh - 1.1 * u, 1.1 * u);
  ctx.lineTo(hw, -hh + 1.1 * u);
  ctx.arcTo(hw, -hh, hw - 1.1 * u, -hh, 1.1 * u);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

function mixHex(a, b, t) {
  const parse = (h) => {
    const c = h.replace("#", "");
    return [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16));
  };
  const [r1, g1, b1] = parse(a);
  const [r2, g2, b2] = parse(b);
  const mix = (x, y) => Math.round(x + (y - x) * t).toString(16).padStart(2, "0");
  return `#${mix(r1, r2)}${mix(g1, g2)}${mix(b1, b2)}`;
}

function drawMark(ctx, x, y, size, { bg = CLAY, glyph = SAND, dot = GOLD } = {}) {
  const grad = ctx.createLinearGradient(x, y, x + size, y + size);
  grad.addColorStop(0, bg);
  grad.addColorStop(1, mixHex(bg, "#000000", 0.22));
  roundRect(ctx, x, y, size, size, size * 0.24);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.lineWidth = Math.max(1, size * 0.012);
  roundRect(ctx, x + size * 0.03, y + size * 0.03, size * 0.94, size * 0.94, size * 0.21);
  ctx.stroke();
  drawTools(ctx, x + size * 0.18, y + size * 0.18, size * 0.64, glyph, 2.15);
  ctx.beginPath();
  ctx.arc(x + size * 0.845, y + size * 0.845, size * 0.042, 0, Math.PI * 2);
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
function makeLogo(file, { height = 132, wordColor = INK, markBg = CLAY, markGlyph = SAND, dotColor = GOLD } = {}) {
  const mark = height;
  const px = Math.round(height * 0.82);
  const gap = Math.round(height * 0.22);
  const wordW = Math.ceil(measureWord(px)) + Math.round(height * 0.1);
  const pad = Math.round(height * 0.12);
  const width = mark + gap + wordW + pad * 2;
  const canvas = createCanvas(width, height + pad * 2);
  const ctx = canvas.getContext("2d");
  const y = pad;
  drawMark(ctx, width - pad - mark, y, mark, { bg: markBg, glyph: markGlyph, dot: dotColor });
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

  // full-bleed clay gradient (works with iOS/Android masking)
  const bg = ctx.createLinearGradient(0, 0, size, size);
  bg.addColorStop(0, "#d9644a");
  bg.addColorStop(0.55, CLAY);
  bg.addColorStop(1, "#9c3b29");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // soft top glow + bottom shade for depth
  const glow = ctx.createRadialGradient(size * 0.26, size * 0.18, 0, size * 0.26, size * 0.18, size * 0.85);
  glow.addColorStop(0, "rgba(255,241,230,0.30)");
  glow.addColorStop(1, "rgba(255,241,230,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  const glyph = maskable ? size * 0.52 : size * 0.66;
  const off = (size - glyph) / 2;
  drawTools(ctx, off, off, glyph, SAND, 2.35);

  // gold rivet keeps the family consistent with the in-app mark
  ctx.beginPath();
  ctx.arc(size * 0.8, size * 0.8, size * 0.034, 0, Math.PI * 2);
  ctx.fillStyle = GOLD;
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
  const barW = Math.min(Math.ceil(ctx.measureText(barText).width) + 72, rx - (px0 + pw) - 36);
  roundRect(ctx, rx - barW, 500, barW, 62, 31);
  ctx.fillStyle = CLAY;
  ctx.fill();
  ctx.fillStyle = "#fff6f0";
  ctx.textAlign = "center";
  ctx.fillText(barText, rx - barW / 2, 540);
  writeFileSync(path.join(OUT, "og-image.png"), canvas.toBuffer("image/png"));
  console.log("og-image.png", W, H);
}

makeLogo("logo.png", { wordColor: INK, markBg: CLAY, markGlyph: SAND });
makeLogo("logo-light.png", { wordColor: SAND, markBg: SAND, markGlyph: INK, dotColor: CLAY });
makeIcon("icon-512.png", 512);
makeIcon("icon-192.png", 192);
makeIcon("icon-maskable-512.png", 512, { maskable: true });
makeIcon("apple-touch-icon.png", 180);
makeIcon("favicon-32.png", 32);
await makeOg();
console.log("brand done");
