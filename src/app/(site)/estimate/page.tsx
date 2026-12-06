import type { Metadata } from "next";
import Link from "next/link";
import { CostCalculator } from "@/components/cost-calculator";
import { ApartmentFinishingPlanner } from "@/components/finishing-planner";
import { Icon, IconBadge } from "@/components/icons";
import { getEstimateStats } from "@/lib/safe-data";

export const metadata: Metadata = {
  title: "حاسبة التكلفة ومخطط تشطيب الشقق",
  description:
    "تقدير مبدئي لتكلفة الخدمة الحرفية، مع مخطط ميزانية ومراحل تشطيب الشقق الكامل وباقات الصيانة الدورية.",
  alternates: { canonical: "/estimate" },
};

export const revalidate = 300;

export default async function EstimatePage() {
  const stats = await getEstimateStats();

  return (
    <section className="shell py-14">
      <div className="mx-auto max-w-4xl">
        <span className="eyebrow">حاسبة التكلفة الذكية</span>
        <h1 className="mt-3 text-4xl sm:text-5xl">قدّر تكلفة شغلك أو خطط تشطيب شقتك</h1>
        <p className="mt-3 leading-8 text-ink-2">
          تقدير مبدئي مبني على متوسطات أسعار الخدمات المسعّرة فعلياً على المنصة لكل تخصص، بالإضافة
          إلى مخطط تشطيب الشقق المتكامل على 6 مراحل هندسية.
        </p>

        <div className="mt-8">
          <CostCalculator stats={stats} />
        </div>

        <ApartmentFinishingPlanner />

        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          {[
            {
              icon: "megaphone",
              tone: "clay" as const,
              title: "اطلب عرض سعر",
              text: "انشر طلبك واستقبل عروض من أكتر من حرفي",
              href: "/requests",
            },
            {
              icon: "scale",
              tone: "gold" as const,
              title: "قارن الحرفيين",
              text: "السعر والتقييم والخبرة جنباً لجنب",
              href: "/compare",
            },
            {
              icon: "compass",
              tone: "teal" as const,
              title: "الأقرب ليك",
              text: "رتب النتائج بالمسافة التقريبية",
              href: "/nearby",
            },
          ].map((c) => (
            <Link key={c.href} href={c.href} className="card card-hover flex items-start gap-3.5 p-5">
              <IconBadge name={c.icon} tone={c.tone} size="md" />
              <div>
                <p className="font-semibold">{c.title}</p>
                <p className="mt-0.5 text-xs text-ink-3">{c.text}</p>
              </div>
              <Icon name="arrowLeft" className="ms-auto size-4 shrink-0 text-ink-3" />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
