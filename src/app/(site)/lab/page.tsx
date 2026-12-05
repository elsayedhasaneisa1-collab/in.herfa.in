import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { ViralInnovationLab } from "@/components/viral-lab";
import { getEstimateStats } from "@/lib/data";

export const metadata: Metadata = {
  title: "مختبر ابتكارات حِرفتي وأدوات الترويج الذكي",
  description:
    "أدوات حصرية لأول مرة في مصر: كاشف المغالاة وفاحص الأسعار، مُنشئ عقد الاتفاق والدفعات PNG، تحديد الأعطال على الصورة، واستوديو إعلانات وريلز الحرفيين.",
  alternates: { canonical: "/lab" },
};

export const revalidate = 300;

export default async function InnovationLabPage() {
  const stats = await getEstimateStats();

  return (
    <section className="shell py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow">حصرياً على منصة حِرفتي</span>
          <h1 className="mt-3 text-4xl sm:text-5xl">
            مختبر الابتكارات وأدوات الترويج الفيروسي ✨
          </h1>
          <p className="mt-3 max-w-2xl leading-8 text-ink-2">
            6 أدوات ذكية لم يسبق تنفيذها في أي منصة خدمات عربية: مصممة لحماية العميل من المغالاة،
            تنظيم العقود والدفعات، وتوفير استوديو ترويج كامل للحرفيين على فيسبوك وتيك توك وواتساب.
          </p>
        </div>
        <Link href="/requests" className="btn btn-clay">
          <Icon name="megaphone" className="size-4" />
          اطلب خدمة الآن
        </Link>
      </div>

      <div className="mt-8">
        <ViralInnovationLab stats={stats} />
      </div>
    </section>
  );
}
