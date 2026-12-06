import path from "node:path";
import { createCanvas, registerFont, type CanvasRenderingContext2D } from "canvas";

let fontsReady = false;
export function registerBrandFonts() {
  if (fontsReady) return;
  const dir = path.join(process.cwd(), "public", "fonts");
  registerFont(path.join(dir, "ReemKufi.ttf"), { family: "ReemKufi" });
  registerFont(path.join(dir, "Tajawal-Bold.ttf"), { family: "TajawalBold" });
  fontsReady = true;
}

export const BRAND = {
  ink: "#17140f",
  sand: "#f7f2e8",
  clay: "#d3121b",
  clay2: "#f0434a",
  gold: "#d99b3f",
  word: "حِرفتي",
};

export function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Crossed hammer + wrench mark on the 24-unit grid (shared by canvas + SVG). */
export function drawHammer(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  stroke: string,
  lineWidth: number,
) {
  const u = size / 24;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = stroke;
  ctx.fillStyle = stroke;
  ctx.lineWidth = lineWidth * u;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // wrench: open jaw (top-left) + shaft + box end (bottom-right)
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

  // hammer: shaft (bottom-left → top-right) + solid head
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

export function drawMark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  opts: { bg?: string; glyph?: string; dot?: string } = {},
) {
  const { bg = BRAND.clay, glyph = BRAND.sand, dot = BRAND.gold } = opts;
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
  drawHammer(ctx, x + size * 0.18, y + size * 0.18, size * 0.64, glyph, 2.15);
  ctx.beginPath();
  ctx.arc(x + size * 0.845, y + size * 0.845, size * 0.042, 0, Math.PI * 2);
  ctx.fillStyle = dot;
  ctx.fill();
}

/** Small colour helper so tiles get depth without extra assets. */
export function mixHex(a: string, b: string, t: number) {
  const parse = (h: string) => {
    const c = h.replace("#", "");
    return [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16));
  };
  const [r1, g1, b1] = parse(a);
  const [r2, g2, b2] = parse(b);
  const mix = (x: number, y: number) => Math.round(x + (y - x) * t).toString(16).padStart(2, "0");
  return `#${mix(r1, r2)}${mix(g1, g2)}${mix(b1, b2)}`;
}

export function drawWordmark(
  ctx: CanvasRenderingContext2D,
  rightX: number,
  centerY: number,
  px: number,
  color: string,
) {
  ctx.font = `700 ${px}px "ReemKufi"`;
  ctx.fillStyle = color;
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.direction = "rtl";
  ctx.fillText(BRAND.word, rightX, centerY);
}

export function dottedBackground(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = BRAND.sand;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "rgba(23,20,15,0.10)";
  for (let y = 20; y < h; y += 26)
    for (let x = 20; x < w; x += 26) {
      ctx.beginPath();
      ctx.arc(x, y, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
}

export { createCanvas };
