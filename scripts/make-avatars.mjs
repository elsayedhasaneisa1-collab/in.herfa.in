/**
 * Generates the site's default PNG portraits — one per craft, in the brand identity.
 *
 *   node scripts/make-avatars.mjs
 *
 * Each file is 512×512 PNG built from the brand palette (sand / ink / clay), the craft glyph
 * and the HERFATY emblem, so a craftsman without an uploaded photo still looks deliberate and
 * on-brand instead of showing a grey initial. Output: public/images/avatars/craft-*.png
 * plus a generic member portrait and an owner/monitor portrait.
 */
import fs from "node:fs/promises";
import sharp from "sharp";

const OUT = "public/images/avatars";
const SIZE = 512;

const CRAFTS = [
  ["carpentry", "نجارة", "hammer"],
  ["plumbing", "سباكة", "plumbing"],
  ["electrical", "كهرباء", "zap"],
  ["painting", "دهان وديكور", "roller"],
  ["air-conditioning", "تكييف", "snowflake"],
  ["metalwork", "حدادة", "anvil"],
  ["tailoring", "خياطة", "scissors"],
  ["appliances", "أجهزة منزلية", "wrench"],
  ["tiling", "سيراميك", "tile"],
  ["cleaning", "تنظيف", "sparkles"],
];

/* Simple, readable line glyphs (24×24 grid) — one per craft. */
const GLYPHS = {
  hammer:
    '<path d="M13.9 4.2 19.8 10.1a1.5 1.5 0 0 1 0 2.1l-1.7 1.7-8-8 1.7-1.7a1.5 1.5 0 0 1 2.1 0Z"/><path d="m12.7 9.3-7.5 7.5a2.1 2.1 0 0 0 3 3l7.5-7.5"/>',
  plumbing:
    '<path d="M3 5h7v3h5a6 6 0 0 1 6 6v2h-5v-2a1 1 0 0 0-1-1H9v2H3z"/><path d="M10 8V4m-3 0h6m3 14h6M3 4v12"/>',
  zap: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>',
  roller:
    '<rect x="3" y="4" width="14" height="6" rx="1.5"/><path d="M17 7h3v4h-8v3"/><rect x="10" y="14" width="4" height="7" rx="1.5"/>',
  snowflake:
    '<path d="M12 2v20M4 6l16 12M20 6 4 18"/><path d="M12 6l2.5-2.5M12 6 9.5 3.5M12 18l2.5 2.5M12 18l-2.5 2.5"/>',
  anvil:
    '<path d="M4 9h9l6 3v3H9l-2 3H4z"/><path d="M9 21h8M7 15l-3 6"/>',
  scissors:
    '<circle cx="6" cy="6" r="2.6"/><circle cx="6" cy="18" r="2.6"/><path d="M8.2 7.6 20 18M8.2 16.4 20 6"/>',
  wrench:
    '<path d="M15.7 3.7a4.6 4.6 0 0 0-4.2 6.3l-7.2 7.2a2.2 2.2 0 0 0 3.1 3.1l7.2-7.2a4.6 4.6 0 1 0 1.1-9.4Z"/>',
  tile: '<rect x="3" y="3" width="7.5" height="7.5" rx="1"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1"/>',
  sparkles:
    '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z"/><path d="M18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9Z"/>',
  star: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.9Z"/>',
  shield: '<path d="M12 3l7 3v6c0 4.2-3 7.6-7 9-4-1.4-7-4.8-7-9V6Z"/>',
  crown: '<path d="M3 8l4 4 5-6 5 6 4-4-2 11H5Z"/>',
};

/** Brand palette (matches globals.css light theme). */
const SAND = "#f7f2e8";
const SAND_2 = "#efe7d8";
const INK = "#17140f";
const CLAY = "#b84a32";
const GOLD = "#d99b3f";

function portrait({ glyph, label, accent = CLAY, monogram = "" }) {
  const g = GLYPHS[glyph] ?? GLYPHS.wrench;
  const initials = monogram
    ? `<text x="256" y="352" text-anchor="middle" font-family="Reem Kufi, sans-serif" font-size="150" font-weight="700" fill="${INK}">${monogram}</text>`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${SAND}"/>
      <stop offset="1" stop-color="${SAND_2}"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.5" cy="0.28" r="0.72">
      <stop offset="0" stop-color="${accent}" stop-opacity="0.20"/>
      <stop offset="1" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <rect width="512" height="512" fill="url(#bg)"/>
  <rect width="512" height="512" fill="url(#glow)"/>

  <!-- subtle workshop grid -->
  <g stroke="${INK}" stroke-opacity="0.05" stroke-width="1">
    ${[64, 128, 192, 256, 320, 384, 448].map((n) => `<line x1="${n}" y1="0" x2="${n}" y2="512"/>`).join("")}
    ${[64, 128, 192, 256, 320, 384, 448].map((n) => `<line x1="0" y1="${n}" x2="512" y2="${n}"/>`).join("")}
  </g>

  <!-- brand ring -->
  <circle cx="256" cy="238" r="164" fill="none" stroke="${accent}" stroke-opacity="0.35" stroke-width="3"/>
  <circle cx="256" cy="238" r="140" fill="${SAND}" stroke="${INK}" stroke-opacity="0.08" stroke-width="2"/>

  <!-- craft glyph -->
  <g transform="translate(256 238) scale(6.4) translate(-12 -12)" fill="none" stroke="${accent}"
     stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${g}</g>

  ${initials}

  <!-- label plate -->
  <rect x="96" y="396" width="320" height="62" rx="31" fill="${INK}"/>
  <text x="256" y="436" text-anchor="middle" direction="rtl"
        font-family="IBM Plex Sans Arabic, Tajawal, sans-serif" font-size="27" font-weight="600" fill="${SAND}">${label}</text>

  <!-- emblem mark -->
  <circle cx="432" cy="80" r="30" fill="${CLAY}"/>
  <text x="432" y="90" text-anchor="middle" font-family="Reem Kufi, sans-serif" font-size="26" font-weight="700" fill="${SAND}">ح</text>
  <circle cx="80" cy="80" r="6" fill="${GOLD}"/>
</svg>`;
}

await fs.mkdir(OUT, { recursive: true });

for (const [slug, label, glyph] of CRAFTS) {
  const svg = portrait({ glyph, label });
  const file = `${OUT}/craft-${slug}.png`;
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).resize(SIZE, SIZE).toFile(file);
  console.log("wrote", file);
}

/* Generic member portrait + the platform/monitor portrait (no craft). */
const generic = portrait({ glyph: "star", label: "حرفي في حِرفتي", accent: CLAY });
await sharp(Buffer.from(generic)).png({ compressionLevel: 9 }).toFile(`${OUT}/member.png`);
const monitor = portrait({ glyph: "shield", label: "فريق حِرفتي", accent: INK, monogram: "ح" });
await sharp(Buffer.from(monitor)).png({ compressionLevel: 9 }).toFile(`${OUT}/team.png`);
console.log("wrote", `${OUT}/member.png`, `${OUT}/team.png`);
