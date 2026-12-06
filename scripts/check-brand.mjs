import fs from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";
import sharp from "sharp";
const brand = JSON.parse(await fs.readFile("src/config/brand.json", "utf8"));
const manifest = JSON.parse(
  await fs.readFile("public/manifest.webmanifest", "utf8"),
);
const base = path.join("public", brand.base);
for (const icon of manifest.icons) {
  assert(icon.src.startsWith(brand.base + "/"));
  const expected = Number(icon.sizes.split("x")[0]);
  const source = path.join("public", icon.src),
    m = await sharp(source).metadata();
  assert.equal(m.width, expected);
  assert.equal(m.height, expected);
  const { data, info } = await sharp(source)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let red = 0;
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * 4;
      if (icon.purpose === "maskable")
        assert.equal(data[i + 3], 255, "Android maskable icon must be opaque");
      if (
        data[i] > 120 &&
        data[i + 1] < 75 &&
        data[i + 2] < 85 &&
        data[i + 3] > 220
      ) {
        red++;
        if (icon.purpose === "maskable")
          assert(
            Math.hypot(x + 0.5 - expected / 2, y + 0.5 - expected / 2) <=
              expected * 0.4,
            "Logo outside Android safe circle",
          );
      }
    }
  assert(red > expected * expected * 0.08, "Missing red mark");
}
for (const [name, size] of [
  ["favicon-16", 16],
  ["favicon-32", 32],
  ["favicon-48", 48],
  ["apple-touch-icon", 180],
]) {
  const m = await sharp(path.join(base, name + ".png")).metadata();
  assert.equal(m.width, size);
  assert.equal(m.height, size);
}
const apple = await sharp(path.join(base, "apple-touch-icon.png")).metadata();
assert.equal(
  apple.hasAlpha,
  false,
  "Apple homescreen icon must have RGB, not transparency",
);
const og = await sharp(path.join("public", brand.share)).metadata();
assert.equal(og.width, 1200);
assert.equal(og.height, 630);
assert.equal(og.format, "png");
const ico = await fs.readFile("public/favicon.ico");
assert.equal(ico.readUInt16LE(2), 1);
assert.equal(ico.readUInt16LE(4), 3);
console.log(
  "PASS: PWA, 3 favicon sizes, real ICO, Apple RGB, 2 maskable safe zones, 1200×630 OG, versioned URLs.",
);
