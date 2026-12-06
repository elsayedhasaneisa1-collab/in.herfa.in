"use client";

import { useMemo } from "react";
import { EGYPT_OUTLINE, projectEgypt, unprojectEgypt } from "@/lib/geo";

const W = 520;
const H = 440;

export type GovDot = { city: string; lat: number; lng: number; count?: number };

/** Dependency-free stylized Egypt map: pick a work location or show distribution. */
export function EgyptMap({
  mode,
  dots = [],
  value,
  onSelect,
}: {
  mode: "picker" | "distribution";
  dots?: GovDot[];
  value?: { lat: number; lng: number } | null;
  onSelect?: (lat: number, lng: number, city?: string) => void;
}) {
  const outline = useMemo(
    () => EGYPT_OUTLINE.map(([lon, lat]) => projectEgypt(lon, lat, W, H)).map((p) => `${p.x},${p.y}`).join(" "),
    [],
  );

  function handleClick(e: React.MouseEvent<SVGSVGElement>) {
    if (mode !== "picker" || !onSelect) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    const y = ((e.clientY - rect.top) / rect.height) * H;
    const { lat, lng } = unprojectEgypt(x, y, W, H);
    onSelect(lat, lng);
  }

  const max = Math.max(1, ...dots.map((d) => d.count ?? 1));
  const marker = value ? projectEgypt(value.lng, value.lat, W, H) : null;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className={`w-full rounded-2xl border border-ink/15 bg-sand-2 ${mode === "picker" ? "cursor-crosshair" : ""}`}
      onClick={handleClick}
      role="img"
      aria-label="خريطة مصر التقريبية"
    >
      <polygon points={outline} fill="#efe7d8" stroke="#17140f" strokeWidth={2.5} strokeLinejoin="round" />
      {/* Nile hint */}
      <path
        d={`M ${projectEgypt(32.9, 31.4, W, H).x} ${projectEgypt(32.9, 31.4, W, H).y} C ${projectEgypt(31.2, 29.5, W, H).x} ${projectEgypt(31.2, 29.5, W, H).y}, ${projectEgypt(32.6, 26.5, W, H).x} ${projectEgypt(32.6, 26.5, W, H).y}, ${projectEgypt(32.9, 22.2, W, H).x} ${projectEgypt(32.9, 22.2, W, H).y}`}
        fill="none"
        stroke="#1f6f6b"
        strokeOpacity={0.35}
        strokeWidth={3}
      />
      {dots.map((d) => {
        const p = projectEgypt(d.lng, d.lat, W, H);
        const r = mode === "distribution" ? 8 + ((d.count ?? 1) / max) * 22 : 6;
        return (
          <g
            key={d.city}
            className={mode === "picker" ? "cursor-pointer" : ""}
            onClick={(e) => {
              if (mode === "picker" && onSelect) {
                e.stopPropagation();
                onSelect(d.lat, d.lng, d.city);
              }
            }}
          >
            <circle cx={p.x} cy={p.y} r={r} fill="#c8553d" fillOpacity={mode === "distribution" ? 0.55 : 0.8} stroke="#17140f" strokeWidth={1.5} />
            <text x={p.x} y={p.y - r - 6} textAnchor="middle" fontSize={13} fontWeight={700} fill="#17140f">
              {d.city}
              {mode === "distribution" && d.count ? ` (${d.count})` : ""}
            </text>
          </g>
        );
      })}
      {marker ? (
        <g>
          <circle cx={marker.x} cy={marker.y} r={12} fill="#17140f" />
          <circle cx={marker.x} cy={marker.y} r={20} fill="none" stroke="#c8553d" strokeWidth={3} />
          <path
            d={`M ${marker.x - 5} ${marker.y + 0.5} l 3.4 3.4 l 6.6 -7.2`}
            fill="none"
            stroke="#f7f2e8"
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      ) : null}
    </svg>
  );
}
