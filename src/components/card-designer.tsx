"use client";

import { useState } from "react";
import { saveCardAction } from "@/app/actions/dashboard";
import { BusinessCard, type CardData, type CardStyle } from "@/components/business-card";
import { CardDownload } from "@/components/card-download";
import { Icon } from "@/components/icons";
import { CARD_FONTS, CARD_ICONS, CARD_PALETTES, CARD_PATTERNS, CARD_TEMPLATES } from "@/lib/design";

export function CardDesigner({ data, style }: { data: CardData; style: CardStyle }) {
  const [current, setCurrent] = useState<CardStyle>(style);
  const [paletteKey, setPaletteKey] = useState<string>("custom");
  const [saved, setSaved] = useState(false);

  function applyPalette(key: string) {
    const palette = CARD_PALETTES.find((p) => p.key === key);
    if (!palette) return;
    setPaletteKey(key);
    setCurrent((c) => ({
      ...c,
      bgStart: palette.bgStart,
      bgEnd: palette.bgEnd,
      accent: palette.accent,
      textColor: palette.text,
    }));
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
      <div className="card p-6">
        <h2 className="text-xl">معاينة البطاقة</h2>
        <p className="mt-1 text-sm text-ink-3">كل تغيير بتعمله بيظهر على طول.</p>

        <div className="mt-5">
          <BusinessCard data={data} style={current} />
        </div>

        <div className="mt-5">
          <CardDownload data={data} style={current} className="w-full" />
        </div>

        <form action={saveCardAction} className="mt-6 space-y-2 border-t border-ink/10 pt-5">
          <input type="hidden" name="template" value={current.template} />
          <input type="hidden" name="bgStart" value={current.bgStart} />
          <input type="hidden" name="bgEnd" value={current.bgEnd} />
          <input type="hidden" name="accent" value={current.accent} />
          <input type="hidden" name="textColor" value={current.textColor} />
          <input type="hidden" name="font" value={current.font} />
          <input type="hidden" name="pattern" value={current.pattern} />
          <input type="hidden" name="icon" value={current.icon} />
          <input type="hidden" name="tagline" value={current.tagline} />
          <input type="hidden" name="showPhone" value={current.showPhone ? "on" : "off"} />
          <input type="hidden" name="showLocation" value={current.showLocation ? "on" : "off"} />
          <input type="hidden" name="showRating" value={current.showRating ? "on" : "off"} />
          <button
            type="submit"
            onClick={() => setSaved(true)}
            className="btn btn-primary w-full"
          >
            <Icon name="check" className="size-4" strokeWidth={2.4} />
            {saved ? "تم الحفظ" : "احفظ التصميم"}
            {saved ? <Icon name="check" className="size-4" /> : null}
          </button>
        </form>
      </div>

      <div className="space-y-6">
        <div className="card p-6">
          <h2 className="text-xl">القالب والألوان</h2>

          <p className="label mt-4">القالب</p>
          <div className="flex flex-wrap gap-2">
            {CARD_TEMPLATES.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setCurrent((c) => ({ ...c, template: item.key }))}
                className={`rounded-xl border-2 px-3 py-2 text-sm font-semibold transition-colors ${
                  current.template === item.key
                    ? "border-clay bg-clay/10 text-clay"
                    : "border-ink/12 hover:border-ink/25"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <p className="label mt-5">البلاطات</p>
          <div className="flex flex-wrap gap-2">
            {CARD_PALETTES.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => applyPalette(item.key)}
                className={`flex items-center gap-2 rounded-xl border-2 px-3 py-2 text-sm font-semibold transition-colors ${
                  paletteKey === item.key ? "border-clay bg-clay/10 text-clay" : "border-ink/12 hover:border-ink/25"
                }`}
              >
                <span
                  className="size-5 rounded-full border border-ink/15"
                  style={{ background: `linear-gradient(135deg, ${item.bgStart}, ${item.accent})` }}
                />
                {item.label}
              </button>
            ))}
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="accent">
                لون الإبراز
              </label>
              <input
                id="accent"
                type="color"
                value={current.accent}
                onChange={(e) => {
                  setPaletteKey("custom");
                  setCurrent((c) => ({ ...c, accent: e.target.value }));
                }}
                className="h-11 w-full cursor-pointer rounded-xl border border-ink/15 bg-white p-1"
              />
            </div>
            <div>
              <label className="label" htmlFor="textColor">
                لون النص
              </label>
              <input
                id="textColor"
                type="color"
                value={current.textColor}
                onChange={(e) => setCurrent((c) => ({ ...c, textColor: e.target.value }))}
                className="h-11 w-full cursor-pointer rounded-xl border border-ink/15 bg-white p-1"
              />
            </div>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="text-xl">الخط والأيقونة</h2>

          <p className="label mt-4">الخط العربي</p>
          <div className="flex flex-wrap gap-2">
            {CARD_FONTS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setCurrent((c) => ({ ...c, font: item.key }))}
                style={{ fontFamily: item.family }}
                className={`rounded-xl border-2 px-3 py-2 text-sm font-semibold transition-colors ${
                  current.font === item.key ? "border-clay bg-clay/10 text-clay" : "border-ink/12 hover:border-ink/25"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <p className="label mt-5">أيقونة الحرفة</p>
          <div className="grid grid-cols-6 gap-2">
            {CARD_ICONS.map((item) => (
              <button
                key={item.key}
                type="button"
                title={item.label}
                onClick={() => setCurrent((c) => ({ ...c, icon: item.key }))}
                className={`grid aspect-square place-items-center rounded-xl border-2 transition-colors ${
                  current.icon === item.key
                    ? "border-clay bg-clay/10 text-clay"
                    : "border-ink/12 hover:border-ink/25"
                }`}
              >
                <Icon name={item.key} className="size-5" />
              </button>
            ))}
          </div>

          <p className="label mt-5">نقشة الخلفية</p>
          <div className="grid grid-cols-4 gap-2">
            {CARD_PATTERNS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setCurrent((c) => ({ ...c, pattern: item.key }))}
                className={`rounded-xl border-2 px-3 py-2 text-sm font-semibold transition-colors ${
                  current.pattern === item.key
                    ? "border-clay bg-clay/10 text-clay"
                    : "border-ink/12 hover:border-ink/25"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <p className="label mt-5">الجملة على البطاقة</p>
          <input
            className="input"
            value={current.tagline}
            onChange={(e) => setCurrent((c) => ({ ...c, tagline: e.target.value }))}
            placeholder="تشطيب نضيف… وضمان سنة"
          />

          <div className="mt-5 space-y-2">
            {[
              { key: "showPhone" as const, label: "إظهار رقم الهاتف" },
              { key: "showLocation" as const, label: "إظهار المدينة والمنطقة" },
              { key: "showRating" as const, label: "إظهار التقييم وعدد الأعمال" },
            ].map((row) => (
              <label key={row.key} className="flex items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={current[row.key]}
                  onChange={(e) => setCurrent((c) => ({ ...c, [row.key]: e.target.checked }))}
                  className="size-4 accent-clay"
                />
                {row.label}
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
