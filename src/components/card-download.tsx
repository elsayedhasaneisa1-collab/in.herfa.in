"use client";

import { useState } from "react";
import { Icon, ICON_SVG } from "@/components/icons";
import { buildSlugQrMatrix, type CardData, type CardStyle } from "@/components/business-card";
import { SITE_HOST } from "@/lib/site-url";

const SIZES = [
  { key: "4:5", label: "بوست 4:5", width: 1080, height: 1350 },
  { key: "1:1", label: "مربع 1:1", width: 1080, height: 1080 },
  { key: "9:16", label: "ستوري 9:16", width: 1080, height: 1920 },
];

function fontFamily(key: string) {
  if (key === "plex") return '"IBM Plex Sans Arabic", "Tajawal", sans-serif';
  if (key === "tajawal") return '"Tajawal", "IBM Plex Sans Arabic", sans-serif';
  return '"Reem Kufi", "IBM Plex Sans Arabic", sans-serif';
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function loadSvgIcon(name: string, color: string, size: number) {
  const markup = ICON_SVG[name] ?? ICON_SVG.tools;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${markup}</svg>`;
  return new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    void size;
  });
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  if (typeof ctx.roundRect === "function") {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const attempt = current ? `${current} ${word}` : word;
    if (ctx.measureText(attempt).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = attempt;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function renderCraftsmanCard(
  canvas: HTMLCanvasElement,
  data: CardData,
  style: CardStyle,
  width: number,
  height: number,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = width;
  canvas.height = height;

  const s = width / 1080;
  const family = fontFamily(style.font);

  await Promise.all([
    document.fonts.load(`700 ${Math.round(76 * s)}px "Reem Kufi"`),
    document.fonts.load(`600 ${Math.round(34 * s)}px "IBM Plex Sans Arabic"`),
    document.fonts.load(`400 ${Math.round(30 * s)}px "IBM Plex Sans Arabic"`),
  ]);

  /* background ------------------------------------------------------- */
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, style.bgStart);
  bg.addColorStop(1, style.bgEnd);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  /* glow blobs ------------------------------------------------------- */
  const blob = (x: number, y: number, r: number, alpha: number) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, hexToRgba(style.accent, alpha));
    g.addColorStop(1, hexToRgba(style.accent, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  blob(width * 0.15, height * 0.08, width * 0.42, 0.35);
  blob(width * 0.9, height * 0.92, width * 0.5, 0.22);

  /* pattern ---------------------------------------------------------- */
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = hexToRgba(style.accent, 0.5);
  ctx.fillStyle = hexToRgba(style.accent, 0.55);
  if (style.pattern === "dots") {
    const gap = 30 * s;
    for (let y = 0; y < height; y += gap) {
      for (let x = 0; x < width; x += gap) {
        ctx.beginPath();
        ctx.arc(x, y, 2.2 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (style.pattern === "grid") {
    const gap = 64 * s;
    ctx.lineWidth = 1.4 * s;
    for (let y = 0; y < height; y += gap) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    for (let x = 0; x < width; x += gap) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
  } else if (style.pattern === "arc") {
    ctx.lineWidth = 1.6 * s;
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      ctx.arc(width * 0.98, height * 0.04, (i + 1) * 60 * s, 0, Math.PI * 0.9);
      ctx.stroke();
    }
  }
  ctx.restore();

  /* brand row -------------------------------------------------------- */
  const brandIcon = await loadSvgIcon(style.icon, style.bgStart, 40 * s);
  const badgeRadius = 26 * s;
  ctx.fillStyle = style.accent;
  ctx.beginPath();
  ctx.arc(width - 96 * s, 96 * s, badgeRadius, 0, Math.PI * 2);
  ctx.fill();
  if (brandIcon) ctx.drawImage(brandIcon, width - 96 * s - 15 * s, 96 * s - 15 * s, 30 * s, 30 * s);

  ctx.direction = "rtl";
  ctx.textAlign = "right";
  ctx.fillStyle = style.textColor;
  ctx.font = `700 ${Math.round(34 * s)}px "Reem Kufi", sans-serif`;
  ctx.fillText("حِرفتي", width - 136 * s, 108 * s);

  if (data.planBadge) {
    ctx.font = `600 ${Math.round(24 * s)}px "IBM Plex Sans Arabic", sans-serif`;
    const badgeWidth = ctx.measureText(data.planBadge).width + 40 * s;
    ctx.fillStyle = hexToRgba(style.accent, 0.18);
    roundRect(ctx, 60 * s, 74 * s, badgeWidth, 44 * s, 22 * s);
    ctx.fill();
    ctx.fillStyle = style.accent;
    ctx.fillText(data.planBadge, 80 * s, 104 * s);
  }

  /* avatar ----------------------------------------------------------- */
  const avatarR = 120 * s;
  const avatarY = height * 0.235;
  const avatarX = width / 2;

  ctx.save();
  ctx.beginPath();
  ctx.arc(avatarX, avatarY, avatarR + 10 * s, 0, Math.PI * 2);
  ctx.strokeStyle = style.accent;
  ctx.lineWidth = 5 * s;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(avatarX, avatarY, avatarR, 0, Math.PI * 2);
  ctx.clip();
  const photo = await loadImage(data.avatarUrl);
  if (photo) {
    const ratio = Math.max(photo.width / photo.height, 1);
    const drawW = avatarR * 2 * ratio;
    const drawH = avatarR * 2 * ratio;
    ctx.drawImage(photo, avatarX - drawW / 2, avatarY - drawH / 2, drawW, drawH);
  } else {
    ctx.fillStyle = style.accent;
    ctx.fillRect(avatarX - avatarR, avatarY - avatarR, avatarR * 2, avatarR * 2);
    ctx.fillStyle = style.bgStart;
    ctx.textAlign = "center";
    ctx.font = `700 ${Math.round(110 * s)}px "Reem Kufi", sans-serif`;
    ctx.fillText(data.name.slice(0, 1), avatarX, avatarY + 40 * s);
  }
  ctx.restore();

  /* craft + name ----------------------------------------------------- */
  ctx.textAlign = "center";
  ctx.fillStyle = style.accent;
  ctx.font = `600 ${Math.round(36 * s)}px "IBM Plex Sans Arabic", sans-serif`;
  ctx.fillText(data.craft, avatarX, avatarY + avatarR + 86 * s);

  ctx.fillStyle = style.textColor;
  ctx.font = `700 ${Math.round(76 * s)}px "Reem Kufi", sans-serif`;
  ctx.fillText(data.name, avatarX, avatarY + avatarR + 168 * s);

  /* tagline ---------------------------------------------------------- */
  const tagline = (style.tagline || data.bio || "").trim();
  ctx.fillStyle = hexToRgba(style.textColor, 0.82);
  ctx.font = `400 ${Math.round(32 * s)}px "IBM Plex Sans Arabic", sans-serif`;
  const lines = wrapText(ctx, tagline, width * 0.78).slice(0, 3);
  let ty = avatarY + avatarR + 232 * s;
  for (const line of lines) {
    ctx.fillText(line, avatarX, ty);
    ty += 48 * s;
  }

  /* divider ---------------------------------------------------------- */
  const dividerY = height * 0.735;
  ctx.strokeStyle = hexToRgba(style.accent, 0.45);
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.moveTo(width * 0.14, dividerY);
  ctx.lineTo(width * 0.86, dividerY);
  ctx.stroke();

  /* info row --------------------------------------------------------- */
  const infoY = dividerY + 62 * s;
  const phoneIcon = await loadSvgIcon("phone", style.accent, 28 * s);
  const pinIcon = await loadSvgIcon("pin", style.accent, 28 * s);
  const starIcon = await loadSvgIcon("star", "#d99b3f", 28 * s);

  ctx.textAlign = "right";
  ctx.font = `500 ${Math.round(30 * s)}px "IBM Plex Sans Arabic", sans-serif`;
  ctx.fillStyle = style.textColor;
  if (style.showPhone && data.phone) {
    if (phoneIcon) ctx.drawImage(phoneIcon, width - 132 * s, infoY - 26 * s, 28 * s, 28 * s);
    ctx.textAlign = "left";
    ctx.fillText(data.phone, width - 146 * s, infoY);
    ctx.textAlign = "right";
  }
  if (style.showLocation) {
    ctx.textAlign = "left";
    if (pinIcon) ctx.drawImage(pinIcon, 132 * s, infoY - 26 * s, 28 * s, 28 * s);
    ctx.fillText(`${data.city}${data.area ? " - " + data.area : ""}`, 118 * s, infoY);
    ctx.textAlign = "right";
  }

  /* call to action panel --------------------------------------------- */
  const panelY = height * 0.815;
  const panelH = 96 * s;
  ctx.fillStyle = hexToRgba(style.accent, 0.16);
  roundRect(ctx, width * 0.1, panelY, width * 0.8, panelH, 28 * s);
  ctx.fill();
  ctx.strokeStyle = hexToRgba(style.accent, 0.55);
  ctx.lineWidth = 2 * s;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = style.textColor;
  ctx.font = `600 ${Math.round(34 * s)}px "IBM Plex Sans Arabic", sans-serif`;
  ctx.fillText("اتصل دلوقتي واطلب عرض سعر", width / 2, panelY + 60 * s);

  /* QR code badge ---------------------------------------------------- */
  const qr = buildSlugQrMatrix(data.slug || "hirfati");
  const qrBoxSize = 132 * s;
  const qrX = 64 * s;
  const qrY = 140 * s;
  ctx.save();
  // real QR → short profile link; always dark-on-white so every phone camera can scan it
  roundRect(ctx, qrX, qrY, qrBoxSize, qrBoxSize, 16 * s);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  const n = qr.length;
  const cell = (qrBoxSize - 20 * s) / n;
  ctx.fillStyle = "#111111";
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (qr[r][c]) {
        ctx.fillRect(qrX + 10 * s + c * cell, qrY + 10 * s + r * cell, Math.ceil(cell), Math.ceil(cell));
      }
    }
  }
  ctx.restore();

  /* footer ----------------------------------------------------------- */
  const rating = (data.ratingTenths / 10).toFixed(1);
  ctx.textAlign = "right";
  ctx.font = `500 ${Math.round(28 * s)}px "IBM Plex Sans Arabic", sans-serif`;
  ctx.fillStyle = hexToRgba(style.textColor, 0.75);
  ctx.fillText(`${rating}  |  ${data.reviewsCount} تقييم  |  ${data.jobsDone} شغل مكتمل`, width - 60 * s, panelY + 190 * s);

  ctx.textAlign = "left";
  ctx.fillStyle = style.accent;
  ctx.font = `600 ${Math.round(28 * s)}px "IBM Plex Sans Arabic", sans-serif`;
  ctx.fillText(`${SITE_HOST}/craftsmen/${data.slug}`, 60 * s, panelY + 190 * s);

  if (starIcon) ctx.drawImage(starIcon, width / 2 - 150 * s, panelY + 168 * s, 26 * s, 26 * s);
}

function hexToRgba(hex: string, alpha: number) {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function CardDownload({
  data,
  style,
  className = "",
  label = "تحميل البطاقة PNG",
}: {
  data: CardData;
  style: CardStyle;
  className?: string;
  label?: string;
}) {
  const [size, setSize] = useState(SIZES[0]);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function download() {
    setBusy(true);
    try {
      const canvas = document.createElement("canvas");
      await renderCraftsmanCard(canvas, data, style, size.width, size.height);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${data.slug}-business-card-${size.key.replace(":", "x")}.png`;
      link.click();
      URL.revokeObjectURL(url);
      setDone(true);
      setTimeout(() => setDone(false), 2500);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`flex flex-wrap items-center gap-3 ${className}`}>
      <div className="flex items-center gap-1 rounded-full border border-ink/15 bg-[#fffdf8] p-1">
        {SIZES.map((option) => (
          <button
            key={option.key}
            type="button"
            onClick={() => setSize(option)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
              size.key === option.key ? "bg-ink text-sand" : "text-ink-2 hover:bg-ink/5"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
      <button type="button" onClick={download} disabled={busy} className="btn btn-clay disabled:opacity-70">
        <Icon name="download" className="size-4" />
        {busy ? "جاري التحميل…" : done ? "تم التحميل" : label}
        {done && !busy ? <Icon name="check" className="size-4" /> : null}
      </button>
    </div>
  );
}
