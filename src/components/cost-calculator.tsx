"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Icon } from "@/components/icons";

export type EstimateStat = { craft: string; min: number; avg: number; max: number; total: number };

export function CostCalculator({ stats }: { stats: EstimateStat[] }) {
  const [craft, setCraft] = useState(stats[0]?.craft ?? "");
  const [qty, setQty] = useState(1);
  const [complexity, setComplexity] = useState(1);
  const [materials, setMaterials] = useState(true);
  const [urgent, setUrgent] = useState(false);

  const stat = stats.find((s) => s.craft === craft) ?? stats[0];

  const range = useMemo(() => {
    if (!stat) return null;
    const base = stat.avg || stat.min || 500;
    const mult = complexity * (materials ? 1.25 : 1) * (urgent ? 1.2 : 1);
    const low = Math.round((Math.max(stat.min, base * 0.7) * qty * mult) / 10) * 10;
    const high = Math.round((Math.max(stat.max, base * 1.4) * qty * mult) / 10) * 10;
    return { low, high: Math.max(high, low + 100) };
  }, [stat, qty, complexity, materials, urgent]);

  return (
    <div className="card p-6 sm:p-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="cc-craft">
            التخصص
          </label>
          <select id="cc-craft" className="input" value={craft} onChange={(e) => setCraft(e.target.value)}>
            {stats.map((s) => (
              <option key={s.craft} value={s.craft}>
                {s.craft} ({s.total} خدمة مسعّرة)
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="cc-qty">
            الكمية / عدد الوحدات
          </label>
          <input
            id="cc-qty"
            type="number"
            min={1}
            max={50}
            className="input"
            value={qty}
            onChange={(e) => setQty(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
          />
        </div>
        <div>
          <label className="label" htmlFor="cc-complexity">
            نوع الشغل
          </label>
          <select id="cc-complexity" className="input" value={complexity} onChange={(e) => setComplexity(Number(e.target.value))}>
            <option value={0.8}>بسيط / صيانة سريعة</option>
            <option value={1}>متوسط</option>
            <option value={1.5}>تشطيب / تنفيذ كامل</option>
          </select>
        </div>
        <div className="flex flex-col justify-end gap-2">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={materials} onChange={(e) => setMaterials(e.target.checked)} className="size-4 accent-clay" />
            شامل الخامات
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={urgent} onChange={(e) => setUrgent(e.target.checked)} className="size-4 accent-clay" />
            تنفيذ عاجل (خلال 24 ساعة)
          </label>
        </div>
      </div>

      {range ? (
        <div className="mt-6 rounded-2xl bg-ink p-6 text-center text-sand">
          <p className="text-xs text-sand/60">تقدير مبدئي مبني على أسعار الخدمات الفعلية على المنصة</p>
          <p className="stat-num mt-2 text-4xl text-clay-2">
            {range.low.toLocaleString("ar-EG")} – {range.high.toLocaleString("ar-EG")} ج.م
          </p>
          <p className="mt-2 text-xs text-sand/60">
            السعر النهائي بيتحدد بعرض سعر من الحرفي بعد المعاينة أو صور المشكلة.
          </p>
          <Link
            href={`/requests?craft=${encodeURIComponent(craft)}&budgetMin=${range.low}&budgetMax=${range.high}${urgent ? "&urgent=1" : ""}`}
            className="btn btn-clay mt-5"
          >
            <Icon name="send" className="size-4" />
            اطلب عرض سعر دقيق بهذا النطاق
          </Link>
        </div>
      ) : null}
    </div>
  );
}
