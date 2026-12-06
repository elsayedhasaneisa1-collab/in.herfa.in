// Rebuild the install icons, wordmarks, and 1200×630 social cover from the two source SVGs.
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { createCanvas, loadImage, registerFont } from "canvas";
const root = process.cwd();
const dir = path.join(root, "public/brand");
registerFont(path.join(root, "public/fonts/ReemKufi.ttf"), {
  family: "ReemKufi",
});
registerFont(path.join(root, "public/fonts/Tajawal-Bold.ttf"), {
  family: "TajawalBrand",
});
const svg = await fs.readFile(path.join(dir, "house-tools.svg"));
for (const [name, size, inset] of [
  ["favicon-32", 32, 1],
  ["apple-touch-icon", 180, 12],
  ["icon-192", 192, 13],
  ["icon-512", 512, 34],
  ["icon-maskable-512", 512, 73],
]) {
  const mark = await sharp(svg)
    .resize(size - inset * 2, size - inset * 2)
    .png()
    .toBuffer();
  const tile = `<svg width="${size}" height="${size}"><defs><linearGradient id="s" x2="0.4" y2="1"><stop stop-color="#ffffff"/><stop offset=".72" stop-color="#ffffff"/><stop offset="1" stop-color="#f8ebec"/></linearGradient></defs><rect width="100%" height="100%" rx="${name.includes("maskable") ? 0 : Math.round(size * 0.215)}" fill="url(#s)"/></svg>`;
  await sharp(Buffer.from(tile))
    .composite([{ input: mark, top: inset, left: inset }])
    .png()
    .toFile(path.join(dir, name + ".png"));
}
const mark = await loadImage(
  await sharp(svg).resize(400, 400).png().toBuffer(),
);
for (const [name, color] of [
  ["logo", "#202224"],
  ["logo-light", "#ffffff"],
]) {
  const c = createCanvas(465, 164),
    ctx = c.getContext("2d");
  ctx.drawImage(mark, 295, 2, 156, 156);
  ctx.direction = "rtl";
  ctx.textAlign = "right";
  ctx.fillStyle = color;
  ctx.font = "bold 94px ReemKufi";
  ctx.fillText("حِرفتي", 282, 108);
  ctx.font = "22px TajawalBrand";
  ctx.fillText("دليل الحرفيين في مصر", 276, 145);
  await fs.writeFile(path.join(dir, name + ".png"), c.toBuffer());
}
const c = createCanvas(1200, 630),
  ctx = c.getContext("2d");
ctx.fillStyle = "#faf8f4";
ctx.fillRect(0, 0, 1200, 630);
const photo = await loadImage(
  path.join(root, "public/images/workshop-cover.jpg"),
);
ctx.save();
ctx.beginPath();
ctx.moveTo(0, 0);
ctx.lineTo(532, 0);
ctx.lineTo(453, 630);
ctx.lineTo(0, 630);
ctx.clip();
const scale = Math.max(560 / photo.width, 630 / photo.height);
ctx.drawImage(
  photo,
  (520 - photo.width * scale) / 2,
  0,
  photo.width * scale,
  photo.height * scale,
);
ctx.restore();
ctx.fillStyle = "#dc2430";
ctx.beginPath();
ctx.moveTo(529, 0);
ctx.lineTo(540, 0);
ctx.lineTo(462, 630);
ctx.lineTo(451, 630);
ctx.fill();
ctx.drawImage(mark, 1044, 40, 100, 100);
ctx.direction = "rtl";
ctx.textAlign = "right";
ctx.fillStyle = "#202224";
ctx.font = "bold 61px ReemKufi";
ctx.fillText("حِرفتي", 1023, 120);
ctx.fillStyle = "#d72530";
ctx.font = "24px TajawalBrand";
ctx.fillText("دليل الحرفيين في مصر", 1134, 202);
ctx.fillStyle = "#222326";
ctx.font = "bold 72px TajawalBrand";
ctx.fillText("لكل شغلانة،", 1134, 302);
ctx.fillStyle = "#d72530";
ctx.fillText("حرفيّها الصح.", 1134, 393);
ctx.fillStyle = "#62656a";
ctx.font = "30px TajawalBrand";
ctx.fillText("اكتشف أهل الصنعة في منطقتك.", 1134, 466);
ctx.fillStyle = "#d9d6d2";
ctx.fillRect(550, 523, 584, 1);
ctx.font = "bold 17px sans-serif";
ctx.fillStyle = "#5e6166";
ctx.direction = "ltr";
ctx.textAlign = "left";
ctx.fillText("HIRFATI  /  CRAFT DIRECTORY", 555, 570);
ctx.drawImage(
  await loadImage(
    await sharp(path.join(dir, "craft-community.svg"))
      .resize(65, 65)
      .png()
      .toBuffer(),
  ),
  1075,
  536,
  68,
  68,
);
await fs.writeFile(path.join(dir, "og-image.png"), c.toBuffer("image/png"));
console.log(
  "Generated all install icons, wordmarks, and 1200×630 social image.",
);
