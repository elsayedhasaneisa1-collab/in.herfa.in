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
  clay: "#c8553d",
  clay2: "#e0714c",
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
  ctx.lineWidth = lineWidth * u;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(3.5 * u, 20.5 * u);
  ctx.lineTo(12 * u, 12 * u);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(10.5 * u, 8.5 * u);
  ctx.lineTo(13.5 * u, 5.5 * u);
  ctx.lineTo(19.5 * u, 11.5 * u);
  ctx.lineTo(16.5 * u, 14.5 * u);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(13.5 * u, 11.5 * u);
  ctx.lineTo(17.5 * u, 15.5 * u);
  ctx.stroke();
  ctx.restore();
}

export function drawMark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  opts: { bg?: string; glyph?: string; dot?: string } = {},
) {
  const { bg = BRAND.ink, glyph = BRAND.sand, dot = BRAND.clay } = opts;
  roundRect(ctx, x, y, size, size, size * 0.24);
  ctx.fillStyle = bg;
  ctx.fill();
  drawHammer(ctx, x + size * 0.08, y + size * 0.08, size * 0.84, glyph, 2.1);
  ctx.beginPath();
  ctx.arc(x + size * 0.06, y + size * 0.98, size * 0.13, 0, Math.PI * 2);
  ctx.fillStyle = dot;
  ctx.fill();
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
