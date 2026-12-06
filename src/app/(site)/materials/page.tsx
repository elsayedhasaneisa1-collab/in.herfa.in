import type { Metadata } from "next";
import Link from "next/link";
import { AdBanner } from "@/components/ad-banner";
import { Icon, IconBadge } from "@/components/icons";
import { MaterialsSmartTools } from "@/components/materials-tools";
import { getActiveAds } from "@/lib/safe-data";

export const metadata: Metadata = {
  title: "سوق الخامات وحاسبة الكميات ومعاينة الألوان",
  description:
    "موردو الخامات والأدوات ومواد البناء للحرفيين والعملاء، مع حاسبة كميات الدهان والسيراميك ومعاينة ألوان الغرف التفاعلية.",
  alternates: { canonical: "/materials" },
};

export const revalidate = 60;

export default async function MaterialsPage() {
  const suppliers = await getActiveAds("materials", 8);
  const fallback = suppliers.length ? suppliers : await getActiveAds(undefined, 4);

  return (
    <section className="shell py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow">سوق الخامات والأدوات</span>
          <h1 className="mt-3 text-4xl sm:text-5xl">خامات معتمدة + حاسبة الكميات والألوان</h1>
          <p className="mt-3 max-w-2xl leading-8 text-ink-2">
            احسب كميات الدهان والمعجون والسيراميك وأسلاك الكهرباء بدقة هندسية، جرّب تناسق ألوان
            الحائط والخشب، وتصفح عروض الموردين المعتمدين.
          </p>
        </div>
        <Link href="/craftsmen" className="btn btn-clay">
          <Icon name="search" className="size-4" />
          لاقي الحرفي المناسب
        </Link>
      </div>

      {/* Smart Materials Calculator + Interactive Room Color Visualizer */}
      <MaterialsSmartTools />

      <div className="mt-10 space-y-4">
        <h2 className="text-2xl">عروض الموردين وتوكيلات الخامات</h2>
        {fallback.map((ad) => (
          <AdBanner key={ad.id} ad={ad} />
        ))}
        {!fallback.length ? (
          <p className="card p-10 text-center text-ink-3">
            لسه مفيش موردين مسجّلين — كن أول مورد في سوق الخامات.
          </p>
        ) : null}
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        {[
          {
            icon: "tag",
            tone: "clay" as const,
            title: "اشتراكات للمحلات",
            text: "ظهور دائم في سوق الخامات مع متابعة نقرات وعروض",
          },
          {
            icon: "building",
            tone: "gold" as const,
            title: "شركات توريدات",
            text: "باقات شركات للموردين الكبار بأسعار الجملة",
          },
          {
            icon: "shield",
            tone: "teal" as const,
            title: "موردون معتمدون",
            text: "الإدارة بتراجع بيانات الموردين قبل النشر",
          },
        ].map((c) => (
          <div key={c.title} className="card flex items-start gap-3.5 p-5">
            <IconBadge name={c.icon} tone={c.tone} size="md" />
            <div>
              <p className="font-semibold">{c.title}</p>
              <p className="mt-1 text-xs leading-6 text-ink-3">{c.text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
