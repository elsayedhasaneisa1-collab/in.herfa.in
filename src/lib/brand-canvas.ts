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

  // Subtle inner shield glow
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

  // Forged hammer head with clay fill
  ctx.beginPath();
  ctx.moveTo(11 * u, 8.2 * u);
  ctx.lineTo(14.2 * u, 5 * u);
  ctx.lineTo(19 * u, 9.8 * u);
  ctx.lineTo(15.8 * u, 13 * u);
  ctx.closePath();
  ctx.fillStyle = BRAND.clay2;
  ctx.fill();
  ctx.stroke();

  // Golden spark dot
  ctx.beginPath();
  ctx.arc(8.5 * u, 8.5 * u, 1.6 * u, 0, Math.PI * 2);
  ctx.fillStyle = BRAND.gold;
  ctx.fill();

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
  roundRect(ctx, x, y, size, size, size * 0.26);
  ctx.fillStyle = bg;
  ctx.fill();
  drawHammer(ctx, x + size * 0.08, y + size * 0.08, size * 0.84, glyph, 2.0);
  ctx.beginPath();
  ctx.arc(x + size * 0.14, y + size * 0.86, size * 0.09, 0, Math.PI * 2);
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
