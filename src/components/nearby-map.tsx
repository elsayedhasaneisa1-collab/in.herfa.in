"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { bearingDeg } from "@/lib/geo";

export type MapPin = {
  id: number;
  slug: string;
  name: string;
  craft: string;
  lat: number;
  lng: number;
  distanceKm?: number;
  ratingTenths: number;
  available: boolean;
};

/** Dependency-free interactive radial map: privacy-safe approximate pins,
 *  distance rings, pan & zoom. No third-party tiles, no tracking. */
export function NearbyMap({
  center,
  radiusKm,
  pins,
}: {
  center: { lat: number; lng: number };
  radiusKm: number;
  pins: MapPin[];
}) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [selected, setSelected] = useState<MapPin | null>(null);
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);

  const placed = useMemo(() => {
    const R = 250;
    return pins.map((p) => {
      const dist = p.distanceKm ?? radiusKm * 0.6;
      const bearing = bearingDeg(center.lat, center.lng, p.lat, p.lng);
      const r = Math.min(1, dist / radiusKm) * R;
      const rad = ((bearing - 90) * Math.PI) / 180;
      return { ...p, x: 300 + r * Math.cos(rad), y: 300 + r * Math.sin(rad) };
    });
  }, [pins, center, radiusKm]);

  function onPointerDown(e: React.PointerEvent<SVGSVGElement>) {
    drag.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
    (e.target as Element).setPointerCapture?.(e.pointerId);
  }
  function onPointerMove(e: React.PointerEvent<SVGSVGElement>) {
    if (!drag.current) return;
    setPan({
      x: drag.current.px + (e.clientX - drag.current.x),
      y: drag.current.py + (e.clientY - drag.current.y),
    });
  }
  function onPointerUp() {
    drag.current = null;
  }

  const rings = [0.25, 0.5, 0.75, 1];

  return (
    <div className="relative overflow-hidden rounded-3xl border-2 border-ink bg-ink">
      <svg
        viewBox="0 0 600 600"
        className="h-[380px] w-full cursor-grab touch-none active:cursor-grabbing sm:h-[440px]"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        onWheel={(e) => setZoom((z) => Math.min(3, Math.max(0.6, z - Math.sign(e.deltaY) * 0.15)))}
        role="img"
        aria-label="خريطة تقريبية للحرفيين القريبين"
      >
        <g transform={`translate(${300 + pan.x} ${300 + pan.y}) scale(${zoom}) translate(-300 -300)`}>
          <rect x={-600} y={-600} width={1800} height={1800} fill="#17140f" />
          {Array.from({ length: 24 }).map((_, i) => (
            <g key={i} stroke="#f7f2e8" strokeOpacity={0.05}>
              <line x1={i * 50 - 300} y1={-300} x2={i * 50 - 300} y2={900} />
              <line x1={-300} y1={i * 50 - 300} x2={900} y2={i * 50 - 300} />
            </g>
          ))}
          {rings.map((f) => (
            <g key={f}>
              <circle cx={300} cy={300} r={250 * f} fill="none" stroke="#e0714c" strokeOpacity={0.35} strokeDasharray="6 8" />
              <text x={300 + 250 * f - 6} y={296} fill="#f7f2e8" fillOpacity={0.55} fontSize={13} textAnchor="end">
                {Math.round(radiusKm * f)} كم
              </text>
            </g>
          ))}
          {/* visitor */}
          <circle cx={300} cy={300} r={10} fill="#e0714c" />
          <circle cx={300} cy={300} r={18} fill="none" stroke="#e0714c" strokeOpacity={0.5} />
          <text x={300} y={336} fill="#f7f2e8" fontSize={14} textAnchor="middle" fontWeight={700}>
            موقعك
          </text>
          {placed.map((p) => (
            <g
              key={p.id}
              transform={`translate(${p.x} ${p.y})`}
              className="cursor-pointer"
              onPointerUp={(e) => {
                e.stopPropagation();
                setSelected(p);
              }}
            >
              <circle r={13} fill={p.available ? "#4f6b52" : "#57503f"} stroke="#f7f2e8" strokeWidth={2} />
              <text y={5} textAnchor="middle" fontSize={12} fill="#f7f2e8" fontWeight={700}>
                {p.name.slice(0, 1)}
              </text>
              <text y={30} textAnchor="middle" fontSize={12} fill="#f7f2e8" fillOpacity={0.85}>
                {p.name.split(" ")[0]}
              </text>
            </g>
          ))}
        </g>
      </svg>

      <div className="absolute left-3 top-3 flex flex-col gap-1">
        <button type="button" onClick={() => setZoom((z) => Math.min(3, z + 0.25))} className="grid size-9 place-items-center rounded-xl bg-sand text-ink shadow-soft" aria-label="تكبير">
          <Icon name="plus" className="size-4" />
        </button>
        <button type="button" onClick={() => setZoom((z) => Math.max(0.6, z - 0.25))} className="grid size-9 place-items-center rounded-xl bg-sand text-ink shadow-soft" aria-label="تصغير">
          <span className="text-lg leading-none">−</span>
        </button>
        <button type="button" onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }} className="grid size-9 place-items-center rounded-xl bg-sand text-ink shadow-soft" aria-label="إعادة ضبط">
          <Icon name="compass" className="size-4" />
        </button>
      </div>

      <p className="absolute bottom-3 right-3 rounded-full bg-ink/80 px-3 py-1 text-micro text-sand/80">
        مواقع تقريبية فقط (~1 كم) حفاظاً على الخصوصية
      </p>

      {selected ? (
        <div className="absolute inset-x-3 bottom-10 rounded-2xl border border-sand/20 bg-[#fffdf8] p-4 shadow-pop sm:inset-x-auto sm:right-3 sm:w-72">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-display text-lg leading-tight">{selected.name}</p>
              <p className="text-xs text-ink-3">
                {selected.craft} • {(selected.ratingTenths / 10).toFixed(1)} <Icon name="star" className="inline size-3.5 text-gold" filled />
                {typeof selected.distanceKm === "number" ? ` • ${selected.distanceKm} كم` : ""}
              </p>
            </div>
            <button type="button" onClick={() => setSelected(null)} aria-label="إغلاق" className="text-ink-3 hover:text-ink">
              <Icon name="close" className="size-4" />
            </button>
          </div>
          <div className="mt-3 flex gap-2">
            <Link href={`/craftsmen/${selected.slug}`} className="btn btn-clay flex-1 px-3 py-2 text-xs">
              الملف والطلب
            </Link>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${selected.lat},${selected.lng}`}
              target="_blank"
              rel="noreferrer"
              className="btn btn-outline flex-1 px-3 py-2 text-xs"
            >
              الموقع التقريبي
            </a>
          </div>
        </div>
      ) : null}
    </div>
  );
}
