import type { Metadata } from "next";
import Link from "next/link";
import { AdBanner } from "@/components/ad-banner";
import { Icon } from "@/components/icons";
import { getActiveAds } from "@/lib/data";

export const metadata: Metadata = {
  title: "سوق الخامات والأدوات",
  description: "موردو الخامات والأدوات ومواد البناء للحرفيين والعملاء، مع عروض معتمدة من محلات وشركات موثوقة.",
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
          <span className="eyebrow">سوق الخامات</span>
          <h1 className="mt-3 text-4xl sm:text-5xl">خامات وأدوات من موردين معتمدين</h1>
          <p className="mt-3 max-w-2xl leading-8 text-ink-2">
            قسم بيربط الحرفيين والعملاء بمحلات بيع الأدوات والخامات ومواد البناء، بعروض وأسعار
            مباشرة من الموردين.
          </p>
        </div>
        <Link href="/pricing" className="btn btn-clay">
          <Icon name="megaphone" className="size-4" />
          أعلن عن محلك هنا
        </Link>
      </div>

      <div className="mt-8 space-y-4">
        {fallback.map((ad) => (
          <AdBanner key={ad.id} ad={ad} />
        ))}
        {!fallback.length ? (
          <p className="card p-10 text-center text-ink-3">لسه مفيش موردين مسجّلين — كن أول مورد في سوق الخامات.</p>
        ) : null}
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        {[
          { icon: "tag", title: "اشتراكات للمحلات", text: "ظهور دائم في سوق الخامات مع متابعة نقرات وعروض" },
          { icon: "building", title: "شركات توريدات", text: "باقات شركات للموردين الكبار بأسعار الجملة" },
          { icon: "shield", title: "موردون معتمدون", text: "الإدارة بتراجع بيانات الموردين قبل النشر" },
        ].map((c) => (
          <div key={c.title} className="card p-5">
            <Icon name={c.icon} className="size-5 text-clay" />
            <p className="mt-2 font-semibold">{c.title}</p>
            <p className="text-xs text-ink-3">{c.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
