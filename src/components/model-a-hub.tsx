"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon, IconBadge } from "@/components/icons";
import { triggerSphereThemeToggle } from "@/components/theme-toggle";

type FeatureItem = {
  num: number;
  title: string;
  desc: string;
  icon: string;
  tone: "clay" | "gold" | "teal" | "olive" | "ink";
  category: "visual" | "smart" | "trust" | "market";
  href?: string;
  action?: "theme" | "command";
  badge: string;
};

const MODEL_A_24_FEATURES: FeatureItem[] = [
  /* ---- 1–6: Visual, Dark Mode & Navigation ---- */
  {
    num: 1,
    title: "الوضع الليلي بتأثير الكرة المتمددة",
    desc: "انتقال كروي ثلاثي الأبعاد ينطلق من موضع الضغطة عبر View Transitions API مع حفظ تلقائي.",
    icon: "moon",
    tone: "gold",
    category: "visual",
    action: "theme",
    badge: "جرّب التأثير الآن",
  },
  {
    num: 2,
    title: "نظام أيقونات Duotone SVG مزدوج الطبقات",
    desc: "75+ أيقونة هندسية مزدوجة الطبقات مع ميداليات لونية مخصصة لكل حرفة وتخصص.",
    icon: "sparkles",
    tone: "clay",
    category: "visual",
    href: "/craftsmen",
    badge: "75+ أيقونة",
  },
  {
    num: 3,
    title: "لوحة الأوامر والبحث الفوري (⌘K / Ctrl+K)",
    desc: "نافذة Spotlight للوصول السريع لكل التخصصات والمحافظات والأدوات في أجزاء من الثانية.",
    icon: "command",
    tone: "teal",
    category: "visual",
    action: "command",
    badge: "افتح ⌘K",
  },
  {
    num: 4,
    title: "البحث الصوتي باللهجة المصرية (ar-EG)",
    desc: "تحدث بصوتك (مثلاً: سباك في مدينة نصر) ليتعرف النظام تلقائياً على الحرفة والمحافظة.",
    icon: "mic",
    tone: "clay",
    category: "visual",
    action: "command",
    badge: "بحث صوتي",
  },
  {
    num: 5,
    title: "نبض السوق الحي (Live Social Proof)",
    desc: "إشعارات حية غير مزعجة تعرض أحدث العروض المقبولة وتوفير العملاء لحظة بلحظة.",
    icon: "radar",
    tone: "olive",
    category: "visual",
    href: "/requests",
    badge: "مباشر",
  },
  {
    num: 6,
    title: "تطبيق ويب تقدمي PWA يعمل بدون إنترنت",
    desc: "قابل للتثبيت على الموبايل وسطح المكتب مع ذاكرة تخزين ذكية وهيكل Offline.",
    icon: "download",
    tone: "ink",
    category: "visual",
    href: "/help",
    badge: "PWA جاهز",
  },

  /* ---- 7–12: Smart Calculators, Diagnosis & Planners ---- */
  {
    num: 7,
    title: "تشخيص الأعطال الشائعة بالسعر الفوري",
    desc: "أزرار سريعة لأشهر أعطال السباكة والكهرباء والتكييف مع بداية السعر المتوقع فوراً.",
    icon: "zap",
    tone: "clay",
    category: "smart",
    href: "/craftsmen",
    badge: "تشخيص فوري",
  },
  {
    num: 8,
    title: "مُفصّل الفاتورة الذكي وقوالب التسعير",
    desc: "يفصل تكلفة المصنعية عن الخامات وأولوية التنفيذ مع 5 قوالب خدمات جاهزة.",
    icon: "scale",
    tone: "gold",
    category: "smart",
    href: "/estimate",
    badge: "حاسبة مفصلة",
  },
  {
    num: 9,
    title: "مخطط تشطيب الشقق الكامل (6 مراحل)",
    desc: "يحسب ميزانية التشطيب والمدة الزمنية بالمتر المربع مقسمة على 6 مراحل هندسية.",
    icon: "hardhat",
    tone: "clay",
    category: "smart",
    href: "/estimate",
    badge: "مخطط هندسي",
  },
  {
    num: 10,
    title: "حاسبة كميات الخامات (دهان وسيراميك وكهرباء)",
    desc: "تحسب عدد بستلات الدهان، شكاير المعجون واللصق، كراتين السيراميك، ولفات السلك.",
    icon: "tools",
    tone: "teal",
    category: "smart",
    href: "/materials",
    badge: "منع الهدر",
  },
  {
    num: 11,
    title: "معاينة ألوان الدهانات والأخشاب في الغرفة",
    desc: "جرّب 8 درجات دهانات عصرية مع 4 ألوان أخشاب على نموذج غرفة تفاعلي قبل الطلب.",
    icon: "palette",
    tone: "gold",
    category: "smart",
    href: "/materials",
    badge: "معاينة حية",
  },
  {
    num: 12,
    title: "مُوجّه الطوارئ SOS وإرشادات الأمان",
    desc: "فلترة لحظية لحرفيي الطوارئ مع نصائح أمان فورية لحين وصول الفني للمنزل.",
    icon: "zap",
    tone: "clay",
    category: "smart",
    href: "/emergency",
    badge: "طوارئ 24/7",
  },

  /* ---- 13–18: Trust, Warranty, Profile & Verification ---- */
  {
    num: 13,
    title: "سلايدر مقارنة صور (قبل / بعد) التفاعلي",
    desc: "اسحب المؤشر يميناً ويساراً لمقارنة جودة تشطيب الحرفي قبل وبعد التنفيذ مع مكبر صور.",
    icon: "image",
    tone: "clay",
    category: "trust",
    href: "/craftsmen/amir-fathy",
    badge: "سلايدر تفاعلي",
  },
  {
    num: 14,
    title: "شهادة الضمان الرقمية القابلة للتحميل PNG",
    desc: "إصدار وثيقة ضمان رسمية برقم مرجعي وختم ذهبي ورمز QR بعد إتمام الخدمة.",
    icon: "shield",
    tone: "gold",
    category: "trust",
    href: "/track?code=HRF-1042&phone=01022334455",
    badge: "وثيقة PNG",
  },
  {
    num: 15,
    title: "بطاقة الحرفي الرقمية برمز QR و3 مقاسات",
    desc: "بطاقة أعمال احترافية مزودة بـ QR Code وتحميل فوري بمقاسات بوست وستوري ومربع.",
    icon: "idcard",
    tone: "teal",
    category: "trust",
    href: "/craftsmen/amir-fathy",
    badge: "QR + PNG",
  },
  {
    num: 16,
    title: "مصفوفة التوثيق الرباعية للحرفيين والشركات",
    desc: "تحقق من الرقم القومي، مقر الورشة/السجل التجاري، ضمان الخدمة، وتفعيل الهاتف.",
    icon: "check",
    tone: "olive",
    category: "trust",
    href: "/craftsmen/amir-fathy",
    badge: "4 مستويات ثقة",
  },
  {
    num: 17,
    title: "شريط التواصل والطلب العائم للموبايل",
    desc: "أزرار اتصال مباشر وواتساب وطلب معاينة مثبتة أسفل شاشة الموبايل في صفحة الحرفي.",
    icon: "phone",
    tone: "clay",
    category: "trust",
    href: "/craftsmen/amir-fathy",
    badge: "تحويل فوري",
  },
  {
    num: 18,
    title: "حماية الخصوصية والحذف التلقائي لصور الأعطال",
    desc: "إحداثيات تقريبية (~1 كم) وحذف تلقائي لصور مشاكل العملاء بعد انتهاء صلاحيتها.",
    icon: "lock",
    tone: "teal",
    category: "trust",
    href: "/nearby",
    badge: "خصوصية تامة",
  },

  /* ---- 19–24: Marketplace Economy, Group Deals & Security ---- */
  {
    num: 19,
    title: "مُنشئ حملات تجمع الجيران والكمبوند (خصم 30%)",
    desc: "احسب خصم العمارة الجماعي وشارك دعوة جاهزة لجروب الواتساب مع جيرانك.",
    icon: "users",
    tone: "teal",
    category: "market",
    href: "/requests",
    badge: "خصم جماعي",
  },
  {
    num: 20,
    title: "محرك الترشيح الذكي والفائز بالمقارنة",
    desc: "يحلل الحرفيين المقارنين ويحسب نسبة التوافق % ويمنح أوسمة الأوفر والأعلى تقييماً.",
    icon: "crown",
    tone: "gold",
    category: "market",
    href: "/compare",
    badge: "نسبة التوافق %",
  },
  {
    num: 21,
    title: "باقات الصيانة الدورية للمنازل والشركات",
    desc: "عقود صيانة وقائية سنوية وربع سنوية للشقق والفيلات والمكاتب بتوفير يصل لـ 45%.",
    icon: "home",
    tone: "olive",
    category: "market",
    href: "/estimate",
    badge: "عقود سنوية",
  },
  {
    num: 22,
    title: "ملاحظات الطلب الفورية ومشاركة الملخص واتساب",
    desc: "قوالب رسائل سريعة للحرفي ومشاركة ملخص عروض الأسعار مع العائلة عبر واتساب.",
    icon: "chat",
    tone: "teal",
    category: "market",
    href: "/track?code=HRF-1042&phone=01022334455",
    badge: "تتبع تفاعلي",
  },
  {
    num: 23,
    title: "منصة تتويج أبطال الشهر ومؤشر النقاط",
    desc: "لوحة شرف تنافسية للحرفيين الأعلى التزاماً وتقييماً مع شارات إنجاز تلقائية.",
    icon: "medal",
    tone: "gold",
    category: "market",
    href: "/challenge",
    badge: "لوحة الشرف",
  },
  {
    num: 24,
    title: "نظام دفع مؤمّن بمحافظ إلكترونية وتشغيل بـ Env واحد",
    desc: "دعم فودافون واتصالات كاش بإيصالات محمية وصلاحيات RBAC وتشغيل بـ DATABASE_URL فقط.",
    icon: "wallet",
    tone: "clay",
    category: "market",
    href: "/pricing",
    badge: "حماية كاملة",
  },
];

const TABS = [
  { key: "all", label: "كل الـ 24 ميزة (نموذج أ)" },
  { key: "visual", label: "الواجهة والوضع الليلي (6)" },
  { key: "smart", label: "الحاسبات والتشخيص الذكي (6)" },
  { key: "trust", label: "الثقة والضمان والملفات (6)" },
  { key: "market", label: "اقتصاد السوق والتوفير (6)" },
] as const;

export function ModelAFeaturesHub() {
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("all");

  const items =
    tab === "all"
      ? MODEL_A_24_FEATURES
      : MODEL_A_24_FEATURES.filter((f) => f.category === tab);

  return (
    <section id="model-a-features" className="shell scroll-mt-24 py-16">
      {/* Exclusive Viral Innovation Lab Banner */}
      <div className="mb-8 overflow-hidden rounded-3xl border-2 border-gold/50 bg-ink p-6 text-sand shadow-pop sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gold/20 px-3 py-1 text-xs font-bold text-gold">
              <Icon name="rocket" className="size-3.5" />
              حصرياً ولأول مرة في منصات الخدمات العربية
            </span>
            <h2 className="mt-3 text-2xl text-sand sm:text-3xl">
              مختبر ابتكارات «حِرفتي» وأدوات الترويج الفيروسي ✨
            </h2>
            <p className="mt-2 text-xs leading-6 text-sand/75 sm:text-sm">
              جرّب 6 أدوات حصرية للترويج والانتشار: كاشف المغالاة وفاحص الأسعار • مُنشئ عقد الاتفاق
              والدفعات المرحلية PNG • راسم الأعطال التفاعلي على الصور • استوديو بوسترات وريلز
              الحرفيين • فحص أمان الشقة في 60 ثانية • ومولّد كروت الهدايا PNG.
            </p>
          </div>
          <Link href="/lab" className="btn btn-clay shrink-0 text-sm">
            <Icon name="sparkles" className="size-4" />
            افتح مختبر الابتكارات الآن
          </Link>
        </div>
      </div>

      <div className="card relative overflow-hidden border-2 border-ink/15 p-6 sm:p-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="eyebrow">نموذج أ المتكامل • 24 ميزة احترافية</span>
            <h2 className="mt-2 text-3xl sm:text-4xl">
              منظومة «حِرفتي» الذكية — 24 ميزة جاهزة للتجربة الفورية
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-7 text-ink-2">
              تم بناء وتفعيل جميع الـ 24 ميزة بالكامل داخل المنصة: من الوضع الليلي بتأثير الكرة
              والبحث الصوتي، إلى مخطط تشطيب الشقق وشهادة الضمان الرقمية وتجمع الجيران.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
                  tab === t.key
                    ? "bg-clay text-white shadow-soft"
                    : "border border-ink/12 bg-sand-2 text-ink-2 hover:border-clay"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((item) => {
            const inner = (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="grid size-7 place-items-center rounded-full bg-ink font-display text-xs font-bold text-sand">
                      {item.num}
                    </span>
                    <IconBadge name={item.icon} tone={item.tone} size="sm" />
                  </div>
                  <span className="rounded-full bg-clay/12 px-2.5 py-0.5 text-[10px] font-bold text-clay">
                    {item.badge}
                  </span>
                </div>
                <h3 className="mt-3 text-base font-bold text-ink transition-colors group-hover:text-clay">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs leading-6 text-ink-3">{item.desc}</p>
              </>
            );

            if (item.action === "theme") {
              return (
                <button
                  key={item.num}
                  type="button"
                  onClick={(e) =>
                    triggerSphereThemeToggle({
                      x: e.clientX || window.innerWidth / 2,
                      y: e.clientY || 120,
                    })
                  }
                  className="card card-hover group flex flex-col justify-between p-4 text-right"
                >
                  {inner}
                </button>
              );
            }

            if (item.action === "command") {
              return (
                <button
                  key={item.num}
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent("hirfa-open-command"))}
                  className="card card-hover group flex flex-col justify-between p-4 text-right"
                >
                  {inner}
                </button>
              );
            }

            return (
              <Link
                key={item.num}
                href={item.href ?? "/"}
                className="card card-hover group flex flex-col justify-between p-4"
              >
                {inner}
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
