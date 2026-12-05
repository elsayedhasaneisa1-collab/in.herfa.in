import type { Metadata } from "next";
import Link from "next/link";
import { CostCalculator } from "@/components/cost-calculator";
import { Icon } from "@/components/icons";
import { getEstimateStats } from "@/lib/data";

export const metadata: Metadata = {
  title: "حاسبة التكلفة",
  description: "تقدير مبدئي لتكلفة الخدمة الحرفية مبني على أسعار الخدمات الفعلية على المنصة.",
  alternates: { canonical: "/estimate" },
};

export const revalidate = 300;

export default async function EstimatePage() {
  const stats = await getEstimateStats();

  return (
    <section className="shell py-14">
      <div className="mx-auto max-w-3xl">
        <span className="eyebrow">حاسبة التكلفة</span>
        <h1 className="mt-3 text-4xl sm:text-5xl">قدّر تكلفة شغلك قبل ما تطلب</h1>
        <p className="mt-3 leading-8 text-ink-2">
          تقدير مبدئي مبني على متوسطات أسعار الخدمات المسعّرة فعلياً على المنصة لكل تخصص. السعر
          النهائي بيتحدد بعرض سعر من الحرفي بعد المعاينة.
        </p>

        <div className="mt-8">
          <CostCalculator stats={stats} />
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {[
            { icon: "megaphone", title: "اطلب عرض سعر", text: "انشر طلبك واستقبل عروض من أكتر من حرفي", href: "/requests" },
            { icon: "scale", title: "قارن الحرفيين", text: "السعر والتقييم والخبرة جنباً لجنب", href: "/compare" },
            { icon: "compass", title: "الأقرب ليك", text: "رتب النتائج بالمسافة التقريبية", href: "/nearby" },
          ].map((c) => (
            <Link key={c.href} href={c.href} className="card card-hover p-5">
              <Icon name={c.icon} className="size-5 text-clay" />
              <p className="mt-2 font-semibold">{c.title}</p>
              <p className="text-xs text-ink-3">{c.text}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
