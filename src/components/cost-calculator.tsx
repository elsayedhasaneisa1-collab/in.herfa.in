"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Icon, IconBadge } from "@/components/icons";
import { craftIcon } from "@/lib/design";

export type EstimateStat = { craft: string; min: number; avg: number; max: number; total: number };

const SMART_PRESETS = [
  {
    title: "صيانة وشحن تكييف سبليت",
    craft: "تكييف وصيانة",
    qty: 1,
    complexity: 1,
    materials: true,
    urgent: false,
    hint: "غسيل كيماوي + مراجعة ضغط الفريون",
  },
  {
    title: "تغيير خلاطات وصيانة سباكة حمام",
    craft: "سباكة",
    qty: 2,
    complexity: 1,
    materials: false,
    urgent: false,
    hint: "تركيب خلاطين + الكشف على المحابس",
  },
  {
    title: "تجديد ودهان غرفة كاملة",
    craft: "دهان وديكور",
    qty: 1,
    complexity: 1.5,
    materials: true,
    urgent: false,
    hint: "معجون + وشين بلاستيك قابل للغسيل",
  },
  {
    title: "صيانة مطبخ خشب ومفصلات سوفت",
    craft: "نجارة",
    qty: 1,
    complexity: 1,
    materials: true,
    urgent: false,
    hint: "تغيير مفصلات + ضبط الضلف والأدراج",
  },
  {
    title: "إصلاح قفلة كهرباء وتغيير قواطع",
    craft: "كهرباء",
    qty: 1,
    complexity: 1,
    materials: true,
    urgent: true,
    hint: "كشف على لوحة المفاتيح + تغيير الأوتوماتيك",
  },
];

export function CostCalculator({ stats }: { stats: EstimateStat[] }) {
  const [craft, setCraft] = useState(stats[0]?.craft ?? "نجارة");
  const [qty, setQty] = useState(1);
  const [complexity, setComplexity] = useState(1);
  const [materials, setMaterials] = useState(true);
  const [urgent, setUrgent] = useState(false);

  const stat = stats.find((s) => s.craft === craft) ?? stats[0];

  const breakdown = useMemo(() => {
    if (!stat) return null;
    const base = stat.avg || stat.min || 500;
    const laborLow = Math.round((Math.max(stat.min, base * 0.7) * qty * complexity) / 10) * 10;
    const laborHigh = Math.round((Math.max(stat.max, base * 1.35) * qty * complexity) / 10) * 10;

    const matLow = materials ? Math.round((laborLow * 0.3) / 10) * 10 : 0;
    const matHigh = materials ? Math.round((laborHigh * 0.35) / 10) * 10 : 0;

    const urgentFee = urgent ? Math.round(((laborLow + laborHigh) * 0.1) / 10) * 10 : 0;

    const low = laborLow + matLow + urgentFee;
    const high = Math.max(laborHigh + matHigh + urgentFee, low + 100);
    return { low, high, laborLow, laborHigh, matLow, matHigh, urgentFee };
  }, [stat, qty, complexity, materials, urgent]);

  return (
    <div className="space-y-6">
      {/* Quick Presets */}
      <div className="card p-5">
        <p className="flex items-center gap-2 text-xs font-bold text-ink-3">
          <Icon name="sparkles" className="size-4 text-clay" />
          قوالب تسعير سريعة — اضغط لاختيار الخدمة فوراً:
        </p>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {SMART_PRESETS.map((preset) => {
            const active =
              craft === preset.craft &&
              qty === preset.qty &&
              complexity === preset.complexity &&
              materials === preset.materials &&
              urgent === preset.urgent;
            return (
              <button
                key={preset.title}
                type="button"
                onClick={() => {
                  if (stats.some((s) => s.craft === preset.craft)) {
                    setCraft(preset.craft);
                  }
                  setQty(preset.qty);
                  setComplexity(preset.complexity);
                  setMaterials(preset.materials);
                  setUrgent(preset.urgent);
                }}
                className={`flex items-start gap-2.5 rounded-2xl border p-3 text-right transition-all hover:-translate-y-0.5 ${
                  active
                    ? "border-clay bg-clay/10 shadow-soft"
                    : "border-ink/10 bg-sand-2/60 hover:border-clay/50"
                }`}
              >
                <IconBadge name={craftIcon(preset.craft)} size="sm" tone="auto" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-ink">{preset.title}</p>
                  <p className="mt-0.5 truncate text-[11px] text-ink-3">{preset.hint}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Calculator Card */}
      <div className="card p-6 sm:p-8">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="cc-craft">
              التخصص الحرفي
            </label>
            <select
              id="cc-craft"
              className="input"
              value={craft}
              onChange={(e) => setCraft(e.target.value)}
            >
              {stats.map((s) => (
                <option key={s.craft} value={s.craft}>
                  {s.craft} ({s.total} خدمة مسعّرة)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="cc-qty">
              الكمية / عدد الوحدات أو الغرف ({qty})
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQty((v) => Math.max(1, v - 1))}
                className="btn btn-outline size-11 p-0 text-lg"
                aria-label="تقليل الكمية"
              >
                −
              </button>
              <input
                id="cc-qty"
                type="number"
                min={1}
                max={50}
                className="input text-center font-bold"
                value={qty}
                onChange={(e) => setQty(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
              />
              <button
                type="button"
                onClick={() => setQty((v) => Math.min(50, v + 1))}
                className="btn btn-outline size-11 p-0 text-lg"
                aria-label="زيادة الكمية"
              >
                +
              </button>
            </div>
          </div>
          <div>
            <label className="label" htmlFor="cc-complexity">
              حجم ومستوى الشغل
            </label>
            <select
              id="cc-complexity"
              className="input"
              value={complexity}
              onChange={(e) => setComplexity(Number(e.target.value))}
            >
              <option value={0.8}>بسيط / صيانة سريعة</option>
              <option value={1}>متوسط / إصلاح قياسي</option>
              <option value={1.5}>تشطيب / تأسيس وتنفيذ كامل</option>
            </select>
          </div>
          <div className="flex flex-col justify-end gap-2.5">
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-ink/10 bg-sand-2/50 px-3.5 py-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={materials}
                onChange={(e) => setMaterials(e.target.checked)}
                className="size-4 accent-clay"
              />
              شامل الخامات وقطع الغيار الأساسية
            </label>
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-ink/10 bg-sand-2/50 px-3.5 py-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={urgent}
                onChange={(e) => setUrgent(e.target.checked)}
                className="size-4 accent-clay"
              />
              طلب طوارئ مستعجل (خلال ساعات)
            </label>
          </div>
        </div>

        {breakdown ? (
          <div className="mt-6 overflow-hidden rounded-3xl bg-ink p-6 text-sand sm:p-8">
            <div className="text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sand/10 px-3 py-1 text-xs font-semibold text-sand/80">
                <Icon name="scale" className="size-3.5 text-gold" />
                تقدير مبني على متوسطات أسعار الحرفيين الموثقين
              </span>
              <p className="stat-num mt-3 text-4xl text-clay-2 sm:text-5xl">
                {breakdown.low.toLocaleString("ar-EG")} – {breakdown.high.toLocaleString("ar-EG")} ج.م
              </p>
            </div>

            {/* Transparent Cost Breakdown */}
            <div className="mt-6 grid gap-3 border-y border-sand/15 py-4 text-xs sm:grid-cols-3">
              <div className="rounded-2xl bg-sand/5 p-3.5 text-center">
                <p className="text-sand/60">المصنعية وأجر اليد</p>
                <p className="mt-1 font-display text-base font-bold text-sand">
                  {breakdown.laborLow.toLocaleString("ar-EG")} –{" "}
                  {breakdown.laborHigh.toLocaleString("ar-EG")} ج.م
                </p>
              </div>
              <div className="rounded-2xl bg-sand/5 p-3.5 text-center">
                <p className="text-sand/60">الخامات التقديرية</p>
                <p className="mt-1 font-display text-base font-bold text-sand">
                  {materials
                    ? `${breakdown.matLow.toLocaleString("ar-EG")} – ${breakdown.matHigh.toLocaleString("ar-EG")} ج.م`
                    : "على العميل"}
                </p>
              </div>
              <div className="rounded-2xl bg-sand/5 p-3.5 text-center">
                <p className="text-sand/60">أولوية التنفيذ</p>
                <p className="mt-1 font-display text-base font-bold text-gold">
                  {urgent ? `+${breakdown.urgentFee.toLocaleString("ar-EG")} ج.م (طوارئ)` : "موعد عادي بدون رسوم"}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href={`/requests?craft=${encodeURIComponent(craft)}&budgetMin=${breakdown.low}&budgetMax=${breakdown.high}${urgent ? "&urgent=1" : ""}`}
                className="btn btn-clay"
              >
                <Icon name="send" className="size-4" />
                اطلب عروض أسعار بهذا النطاق
              </Link>
              <Link
                href={`/craftsmen?craft=${encodeURIComponent(craft)}`}
                className="btn btn-white"
              >
                <Icon name="users" className="size-4" />
                تصفح حرفيي {craft}
              </Link>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
