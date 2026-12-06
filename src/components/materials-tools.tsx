"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Icon, IconBadge } from "@/components/icons";

const WALL_PALETTES = [
  { name: "فانيلا لاتيه دافئ", code: "HRF-101", hex: "#eee3d1", accent: "#c8553d" },
  { name: "رمادي صخري هادئ", code: "HRF-204", hex: "#d8d7d2", accent: "#1f6f6b" },
  { name: "أخضر ميرمية طبيعي", code: "HRF-309", hex: "#cdd8cc", accent: "#4f6b52" },
  { name: "أزرق نيلي ملكي", code: "HRF-412", hex: "#283c52", accent: "#d99b3f", dark: true },
  { name: "طيني تيراكوتا مصري", code: "HRF-508", hex: "#b85a43", accent: "#f7f2e8", dark: true },
  { name: "أبيض لؤلؤي ناصع", code: "HRF-100", hex: "#f8f6f0", accent: "#17140f" },
  { name: "بيج رملي صحراوي", code: "HRF-615", hex: "#dfc8a7", accent: "#8c4a27" },
  { name: "كشمير عصري ناعم", code: "HRF-720", hex: "#dec6c3", accent: "#6d3b47" },
];

const WOOD_FINISHES = [
  { name: "أرو طبيعي فاتح", hex: "#b88958" },
  { name: "جوز تركي داكن", hex: "#5a3d28" },
  { name: "زان عسلي دافئ", hex: "#9c6234" },
  { name: "أبيض لاكيه مودرن", hex: "#ece7df" },
];

export function MaterialsSmartTools() {
  const [roomArea, setRoomArea] = useState(24);
  const [wallHeight, setWallHeight] = useState(3);
  const [wallColor, setWallColor] = useState(WALL_PALETTES[0]);
  const [woodFinish, setWoodFinish] = useState(WOOD_FINISHES[0]);

  const quantities = useMemo(() => {
    const perimeter = Math.sqrt(roomArea) * 4;
    const netWallArea = Math.round(perimeter * wallHeight * 0.88);
    // Paint & putty
    const paintBstella = Math.max(1, Math.ceil((netWallArea * 2) / 65)); // 2 coats, ~65m2 per 9L bucket
    const puttyBags = Math.max(1, Math.ceil(netWallArea / 18));
    // Ceramic & adhesive
    const ceramicSqm = Math.ceil(roomArea * 1.08); // +8% waste
    const ceramicBoxes = Math.ceil(ceramicSqm / 1.44);
    const adhesiveBags = Math.ceil(roomArea / 4.5);
    // Electrical rolls
    const wireRolls = Math.max(1, Math.ceil(roomArea / 22));

    return {
      netWallArea,
      paintBstella,
      puttyBags,
      ceramicSqm,
      ceramicBoxes,
      adhesiveBags,
      wireRolls,
    };
  }, [roomArea, wallHeight]);

  return (
    <div className="mt-10 grid gap-8 lg:grid-cols-2">
      {/* Feature #18: Materials Quantity Estimator */}
      <div className="card p-6 sm:p-7">
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="eyebrow">حاسبة الخامات الذكية</span>
            <h2 className="mt-1.5 text-2xl">احسب كميات الخامات قبل الشراء</h2>
            <p className="mt-1 text-xs text-ink-3">
              منعاً للهدر أو نقص الخامات أثناء شغل الحرفي — ادخل المساحة وشوف الكميات المضبوطة.
            </p>
          </div>
          <IconBadge name="tools" tone="clay" size="md" />
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="mq-area">
              مساحة الغرفة أو الشقة: <span className="font-bold text-clay">{roomArea} م²</span>
            </label>
            <input
              id="mq-area"
              type="range"
              min={10}
              max={220}
              step={2}
              value={roomArea}
              onChange={(e) => setRoomArea(Number(e.target.value))}
              className="mt-2 h-2 w-full cursor-pointer accent-clay"
            />
          </div>
          <div>
            <label className="label" htmlFor="mq-height">
              ارتفاع السقف (متر)
            </label>
            <select
              id="mq-height"
              value={wallHeight}
              onChange={(e) => setWallHeight(Number(e.target.value))}
              className="input"
            >
              <option value={2.8}>2.8 متر (قياسي)</option>
              <option value={3}>3.0 متر (شقق حديثة)</option>
              <option value={3.4}>3.4 متر (أسقف عالية)</option>
            </select>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {[
            {
              icon: "roller",
              label: "دهان بلاستيك (بستلة 9 لتر)",
              value: `${quantities.paintBstella} بستلة`,
              sub: `لتغطية ~${quantities.netWallArea} م² حوائط (وشين)`,
            },
            {
              icon: "sparkles",
              label: "معجون حوائط أكريليك",
              value: `${quantities.puttyBags} شيكارة`,
              sub: "سيلر + سكينتين معجون",
            },
            {
              icon: "tile",
              label: "سيراميك / بورسلين الأرضية",
              value: `${quantities.ceramicSqm} م²`,
              sub: `حوالي ${quantities.ceramicBoxes} كرتونة (شامل الهالك)`,
            },
            {
              icon: "hammer",
              label: "مادة لصق سيراميك",
              value: `${quantities.adhesiveBags} شيكارة`,
              sub: "شيكارة 25 كجم لكل 4.5 م²",
            },
            {
              icon: "plug",
              label: "لفات سلك كهرباء معتمد",
              value: `${quantities.wireRolls} لفة`,
              sub: "تأسيس إنارة وبرايز (2 مم / 3 مم)",
            },
            {
              icon: "shield",
              label: "نسبة أمان الهالك",
              value: "8% مضمّنة",
              sub: "حساب هندسي يمنع نقص الخامات",
            },
          ].map((item) => (
            <div key={item.label} className="rounded-2xl border border-ink/10 bg-sand-2/70 p-3.5">
              <div className="flex items-center justify-between">
                <Icon name={item.icon} className="size-4 text-clay" />
                <span className="font-display text-base font-bold text-ink">{item.value}</span>
              </div>
              <p className="mt-2 text-xs font-bold text-ink">{item.label}</p>
              <p className="mt-0.5 text-[10px] text-ink-3">{item.sub}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Feature #19: Interactive Room Paint & Wood Visualizer */}
      <div className="card p-6 sm:p-7">
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="eyebrow">معاينة الألوان والديكور</span>
            <h2 className="mt-1.5 text-2xl">جرّب تناسق لون الحائط مع الخشب</h2>
            <p className="mt-1 text-xs text-ink-3">
              اختار درجة الدهان ولون خشب الأبواب/الأثاث وشوف النتيجة قبل ما تطلب النقاش أو النجار.
            </p>
          </div>
          <IconBadge name="palette" tone="gold" size="md" />
        </div>

        {/* Live Architectural Room Mockup */}
        <div
          className="relative mt-5 h-52 overflow-hidden rounded-3xl border-2 border-ink/15 p-5 shadow-inner transition-colors duration-500"
          style={{ backgroundColor: wallColor.hex }}
        >
          {/* Ceiling line */}
          <div className="absolute inset-x-0 top-0 h-3 bg-white/45" />
          {/* Decorative wall frame molding */}
          <div
            className="mx-auto h-28 max-w-xs rounded-xl border-2 opacity-40"
            style={{ borderColor: wallColor.dark ? "#ffffff" : "#17140f" }}
          />
          {/* Door / Cabinet Wood Preview */}
          <div
            className="absolute bottom-7 right-7 h-32 w-20 rounded-t-xl border-2 border-black/25 shadow-soft transition-colors duration-500"
            style={{ backgroundColor: woodFinish.hex }}
          >
            <span className="absolute left-2.5 top-1/2 size-2 rounded-full bg-gold shadow-2xs" />
          </div>
          {/* Sofa / Decor Accent */}
          <div className="absolute bottom-7 left-7 flex items-end gap-2">
            <div
              className="h-14 w-32 rounded-2xl border border-black/15 shadow-soft"
              style={{ backgroundColor: "#262018" }}
            />
          </div>
          {/* Floor baseboard */}
          <div
            className="absolute inset-x-0 bottom-0 h-7 border-t border-black/20 transition-colors duration-500"
            style={{ backgroundColor: woodFinish.hex }}
          />

          <div className="absolute left-3 top-5 rounded-full bg-ink/80 px-3 py-1 text-[11px] font-bold text-sand backdrop-blur-xs">
            {wallColor.name} ({wallColor.code}) + {woodFinish.name}
          </div>
        </div>

        {/* Wall Color Swatches */}
        <div className="mt-4">
          <p className="text-xs font-bold text-ink-3">درجات الدهانات الأكثر طلباً:</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {WALL_PALETTES.map((p) => (
              <button
                key={p.code}
                type="button"
                onClick={() => setWallColor(p)}
                className={`flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-semibold transition-all ${
                  wallColor.code === p.code
                    ? "border-clay bg-clay/10 text-clay shadow-2xs"
                    : "border-ink/12 bg-sand-2/60 text-ink-2 hover:border-clay"
                }`}
              >
                <span
                  className="size-4 rounded-full border border-black/20"
                  style={{ backgroundColor: p.hex }}
                />
                {p.name}
              </button>
            ))}
          </div>
        </div>

        {/* Wood Finish Swatches */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-ink-3">لون الخشب:</span>
            {WOOD_FINISHES.map((w) => (
              <button
                key={w.name}
                type="button"
                onClick={() => setWoodFinish(w)}
                className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                  woodFinish.name === w.name
                    ? "border-clay bg-clay/10 text-clay"
                    : "border-ink/12 text-ink-2"
                }`}
              >
                <span
                  className="size-3.5 rounded-full border border-black/25"
                  style={{ backgroundColor: w.hex }}
                />
                {w.name}
              </button>
            ))}
          </div>
          <Link
            href={`/craftsmen?craft=${encodeURIComponent("دهان وديكور")}`}
            className="text-xs font-bold text-clay hover:underline"
          >
            اطلب نقاش بهذا اللون ←
          </Link>
        </div>
      </div>
    </div>
  );
}
