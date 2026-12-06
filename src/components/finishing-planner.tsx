"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Icon, IconBadge } from "@/components/icons";

const FINISHING_PHASES = [
  {
    key: "سباكة",
    title: "1. تأسيس وتشطيب السباكة والعزل",
    icon: "drop",
    weight: 0.16,
    durationDays: 7,
    items: "مواسير تغذية وصرف + عزل الحمام والمطبخ + تركيب الصحي والخلاطات",
  },
  {
    key: "كهرباء",
    title: "2. تأسيس وتشطيب الكهرباء والذكي",
    icon: "plug",
    weight: 0.17,
    durationDays: 8,
    items: "خراطيم وعلب + سحب الأسلاك المعتمدة + لوحة القواطع والمفاتيح والسبوتات",
  },
  {
    key: "سيراميك وبلاط",
    title: "3. المحارة والسيراميك والبورسلين",
    icon: "tile",
    weight: 0.24,
    durationDays: 12,
    items: "أرضيات الشقة والريسبشن + حوائط الحمامات والمطبخ + الوزرات",
  },
  {
    key: "نجارة",
    title: "4. النجارة والأبواب والمطبخ",
    icon: "hammer",
    weight: 0.18,
    durationDays: 10,
    items: "حلوق الأبواب + تركيب الأبواب الداخلية + تجهيز وتفصيل المطبخ",
  },
  {
    key: "دهان وديكور",
    title: "5. الدهانات والجبس بورد والديكور",
    icon: "roller",
    weight: 0.15,
    durationDays: 10,
    items: "سيلر و3 سكاكين معجون + بطانة ووشين تشطيب قابل للغسيل",
  },
  {
    key: "تكييف وصيانة",
    title: "6. تجهيز وتركيب التكييفات والتسليم",
    icon: "snowflake",
    weight: 0.1,
    durationDays: 3,
    items: "تأسيس مواسير النحاس والصرف + تركيب الوحدات واختبار التبريد",
  },
];

const HOME_CARE_PLANS = [
  {
    name: "باقة رعاية الشقة",
    visits: "زيارتان سنوياً",
    price: 1400,
    save: 950,
    icon: "home",
    tone: "teal" as const,
    perks: [
      "غسيل وصيانة 2 تكييف قبل الصيف",
      "مراجعة شاملة لمحابس وخلاطات السباكة",
      "فحص لوحة الكهرباء والقواطع الأوتوماتيك",
      "خصم 15% على أي طلب طوارئ طوال العام",
    ],
  },
  {
    name: "باقة العمارة والفيلا",
    visits: "4 زيارات ربع سنوية",
    price: 2900,
    save: 2100,
    icon: "crown",
    tone: "gold" as const,
    perks: [
      "صيانة وغسيل حتى 5 تكييفات",
      "فحص خزانات ومواتير المياه والسباكة",
      "صيانة مفصلات الأبواب والمطبخ الخشب",
      "أولوية قصوى في قسم الطوارئ 24 ساعة",
    ],
  },
  {
    name: "باقة المكاتب والشركات",
    visits: "زيارة شهرية منتظمة",
    price: 5400,
    save: 4200,
    icon: "building",
    tone: "clay" as const,
    perks: [
      "عقد صيانة دوري للكهرباء والتكييفات والسباكة",
      "فريق فنيين معتمد وتقارير فحص شهرية",
      "استبدال قطع الغيار الاستهلاكية فوراً",
      "مدير حساب مخصص واستجابة خلال 30 دقيقة",
    ],
  },
];

export function ApartmentFinishingPlanner() {
  const [areaSqm, setAreaSqm] = useState(140);
  const [condition, setCondition] = useState<"red_brick" | "semi" | "renovation">("semi");
  const [grade, setGrade] = useState<"economy" | "lux" | "ultra">("lux");

  const plan = useMemo(() => {
    const basePerSqm =
      grade === "economy" ? 2800 : grade === "lux" ? 4200 : 6200;
    const condFactor =
      condition === "red_brick" ? 1.25 : condition === "semi" ? 1.0 : 0.72;

    const totalAvg = Math.round((areaSqm * basePerSqm * condFactor) / 500) * 500;
    const totalLow = Math.round((totalAvg * 0.88) / 500) * 500;
    const totalHigh = Math.round((totalAvg * 1.14) / 500) * 500;

    const phases = FINISHING_PHASES.map((p) => {
      const cost = Math.round((totalAvg * p.weight) / 100) * 100;
      const days = Math.max(2, Math.round(p.durationDays * (areaSqm / 130) * condFactor));
      return { ...p, cost, days };
    });

    const totalDays = phases.reduce((acc, p) => acc + p.days, 0);
    return { totalAvg, totalLow, totalHigh, phases, totalDays };
  }, [areaSqm, condition, grade]);

  return (
    <div className="mt-12 space-y-10">
      {/* Apartment Finishing Planner */}
      <div className="card overflow-hidden border-2 border-ink/15 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="eyebrow">مخطط تشطيب الشقق الذكي</span>
            <h2 className="mt-2 text-2xl sm:text-3xl">حاسبة ميزانية ومراحل تشطيب شقتك بالكامل</h2>
            <p className="mt-1 text-sm text-ink-2">
              حدد مساحة الشقة وحالتها ومستوى التشطيب، وهنقسملك الميزانية والجدول الزمني على 6 مراحل
              هندسية واضحة.
            </p>
          </div>
          <IconBadge name="hardhat" tone="clay" size="lg" />
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="fp-area">
              مساحة الشقة: <span className="font-bold text-clay">{areaSqm} م²</span>
            </label>
            <input
              id="fp-area"
              type="range"
              min={60}
              max={350}
              step={10}
              value={areaSqm}
              onChange={(e) => setAreaSqm(Number(e.target.value))}
              className="mt-2 h-2 w-full cursor-pointer accent-clay"
            />
            <div className="mt-1 flex justify-between text-[11px] text-ink-3">
              <span>60 م²</span>
              <span>150 م²</span>
              <span>350 م²</span>
            </div>
          </div>

          <div>
            <label className="label" htmlFor="fp-cond">
              حالة الشقة الحالية
            </label>
            <select
              id="fp-cond"
              value={condition}
              onChange={(e) => setCondition(e.target.value as "red_brick" | "semi" | "renovation")}
              className="input"
            >
              <option value="red_brick">على الطوب الأحمر (تأسيس كامل)</option>
              <option value="semi">نصف تشطيب (محارة وحلوق)</option>
              <option value="renovation">تجديد شقة متشطبة</option>
            </select>
          </div>

          <div>
            <label className="label" htmlFor="fp-grade">
              مستوى الخامات والتشطيب
            </label>
            <select
              id="fp-grade"
              value={grade}
              onChange={(e) => setGrade(e.target.value as "economy" | "lux" | "ultra")}
              className="input"
            >
              <option value="economy">عملي اقتصادي ممتاز</option>
              <option value="lux">سوبر لوكس (الأكثر طلباً)</option>
              <option value="ultra">ألترا لوكس فندقي</option>
            </select>
          </div>
        </div>

        {/* Summary Banner */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-ink p-5 text-sand">
          <div>
            <p className="text-xs text-sand/70">إجمالي ميزانية التشطيب التقديرية (مصنعية وخامات)</p>
            <p className="stat-num mt-1 text-3xl text-clay-2 sm:text-4xl">
              {plan.totalLow.toLocaleString("ar-EG-u-nu-latn")} – {plan.totalHigh.toLocaleString("ar-EG-u-nu-latn")} ج.م
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-xl border border-sand/15 bg-sand/10 px-3.5 py-2 text-xs font-bold text-gold">
              المدة التقديرية: ~{plan.totalDays} يوم عمل
            </span>
            <Link
              href={`/requests?craft=${encodeURIComponent("دهان وديكور")}&budgetMin=${plan.totalLow}&budgetMax=${plan.totalHigh}`}
              className="btn btn-clay px-4 py-2.5 text-xs"
            >
              <Icon name="megaphone" className="size-4" />
              اطلب عروض أسعار للتشطيب
            </Link>
          </div>
        </div>

        {/* 6 Phases Grid */}
        <div className="mt-6 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {plan.phases.map((p) => (
            <div
              key={p.key}
              className="flex flex-col justify-between rounded-2xl border border-ink/10 bg-sand-2/60 p-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <IconBadge name={p.icon} size="sm" tone="auto" />
                  <span className="rounded-full bg-clay/12 px-2.5 py-0.5 text-xs font-bold text-clay">
                    ~{p.cost.toLocaleString("ar-EG-u-nu-latn")} ج.م
                  </span>
                </div>
                <h3 className="mt-3 text-sm font-bold text-ink">{p.title}</h3>
                <p className="mt-1 text-xs leading-5 text-ink-3">{p.items}</p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-ink/10 pt-2.5 text-[11px]">
                <span className="font-semibold text-ink-2">المدة: {p.days} أيام</span>
                <Link
                  href={`/craftsmen?craft=${encodeURIComponent(p.key)}`}
                  className="font-bold text-clay hover:underline"
                >
                  حرفيو {p.key} ←
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Periodic Home Care Subscriptions */}
      <div className="card p-6 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="eyebrow">عقود الصيانة الدورية</span>
            <h2 className="mt-2 text-2xl sm:text-3xl">باقات راحة البال للصيانة الوقائية</h2>
            <p className="mt-1 text-sm text-ink-2">
              وفّر حتى 45% من مصاريف الأعطال المفاجئة مع زيارات فحص وصيانة مجدولة لبيتك أو شركتك.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {HOME_CARE_PLANS.map((hc) => (
            <div
              key={hc.name}
              className="card card-hover flex flex-col justify-between border border-ink/12 p-5"
            >
              <div>
                <div className="flex items-center justify-between">
                  <IconBadge name={hc.icon} tone={hc.tone} size="md" />
                  <span className="rounded-full bg-olive/12 px-2.5 py-1 text-[11px] font-bold text-olive">
                    توفير ~{hc.save.toLocaleString("ar-EG-u-nu-latn")} ج.م/سنة
                  </span>
                </div>
                <h3 className="mt-3 text-xl">{hc.name}</h3>
                <p className="text-xs text-ink-3">{hc.visits}</p>
                <p className="stat-num mt-3 text-3xl text-clay">
                  {hc.price.toLocaleString("ar-EG-u-nu-latn")}{" "}
                  <span className="text-xs font-normal text-ink-3">ج.م / سنوياً</span>
                </p>
                <ul className="mt-4 space-y-2 text-xs text-ink-2">
                  {hc.perks.map((perk) => (
                    <li key={perk} className="flex items-start gap-2">
                      <Icon name="check" className="mt-0.5 size-3.5 shrink-0 text-olive" />
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href={`/requests?q=${encodeURIComponent(hc.name)}&budgetMin=${hc.price}&budgetMax=${hc.price}`}
                className="btn btn-outline mt-5 w-full text-xs"
              >
                احجز {hc.name}
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
