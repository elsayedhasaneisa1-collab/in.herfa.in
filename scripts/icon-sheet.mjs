/* Renders a contact sheet of the icon set so we can eyeball consistency.
   Run: node scripts/icon-sheet.mjs  → tmp/icons.png */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import sharp from "sharp";

const source = readFileSync("src/components/icons.tsx", "utf8");
const icons = [...source.matchAll(/^\s{2}([a-zA-Z]+):\s*\n?\s*'([^']*)',$/gm)].map((m) => ({
  name: m[1],
  markup: m[2],
}));

const cols = 8;
const cell = 132;
const rows = Math.ceil(icons.length / cols);
const W = cols * cell;
const H = rows * cell + 40;

const cells = icons
  .map((icon, i) => {
    const x = (i % cols) * cell;
    const y = Math.floor(i / cols) * cell + 20;
    return `
      <g>
        <rect x="${x + 8}" y="${y + 6}" width="${cell - 16}" height="${cell - 26}" rx="18" fill="#fffdf8" stroke="#e2d6c0"/>
        <g transform="translate(${x + cell / 2 - 24} ${y + 40}) scale(2)" fill="none" stroke="#17140f"
           stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${icon.markup}</g>
        <text x="${x + cell / 2}" y="${y + 104}" font-family="DejaVu Sans" font-size="13" fill="#57503f" text-anchor="middle">${icon.name}</text>
      </g>`;
  })
  .join("");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <rect width="${W}" height="${H}" fill="#f7f2e8"/>${cells}</svg>`;

mkdirSync("tmp", { recursive: true });
writeFileSync("tmp/icons.svg", svg);
await sharp(Buffer.from(svg)).png().toFile("tmp/icons.png");
console.log(`rendered ${icons.length} icons → tmp/icons.png`);
console.log(icons.map((i) => i.name).join(", "));
