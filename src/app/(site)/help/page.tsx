import type { Metadata } from "next";
import { HelpSearch } from "@/components/help-search";
import { Icon } from "@/components/icons";
import { JsonLd } from "@/components/json-ld";
import { cachedSettings } from "@/lib/cache";
import { HELP_CATEGORIES } from "@/lib/help";

export const metadata: Metadata = {
  title: "مركز المساعدة",
  description: "كل الاستفسارات والمشاكل وحلولها: الحساب، الطلبات، عروض الأسعار، الموقع، التوثيق، والاشتراكات.",
  alternates: { canonical: "/help" },
};

export const revalidate = 3600;

export default async function HelpPage() {
  const settings = await cachedSettings();
  const faq = HELP_CATEGORIES.flatMap((c) => c.items).map((i) => ({
    "@type": "Question",
    name: i.q,
    acceptedAnswer: { "@type": "Answer", text: i.a },
  }));

  return (
    <section className="shell py-14">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq }} />
      <div className="mx-auto max-w-4xl">
        <span className="eyebrow">مركز المساعدة</span>
        <h1 className="mt-3 text-4xl sm:text-5xl">كل الأسئلة… وحلولها جاهزة</h1>
        <p className="mt-3 leading-8 text-ink-2">
          بلوكات جاهزة وشاملة لكل الاستفسارات والمشاكل الشائعة، مقسمة حسب الموضوع وقابلة للبحث.
        </p>

        <div className="mt-8">
          <HelpSearch categories={HELP_CATEGORIES} />
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-ink/10 bg-ink p-6 text-sand">
            <Icon name="chat" className="size-6 text-clay-2" />
            <p className="mt-3 font-display text-xl">لسه محتاج مساعدة؟</p>
            <p className="mt-1 text-sm text-sand/70">فريق الدعم بيرد خلال ساعات العمل.</p>
            <a href={`mailto:${settings.email}`} className="btn btn-white mt-4 text-sm">
              {settings.email}
            </a>
          </div>
          <div className="rounded-2xl border border-ink/10 bg-[#fffdf8] p-6">
            <Icon name="whatsapp" className="size-6 text-clay" />
            <p className="mt-3 font-display text-xl">واتساب الدعم</p>
            <p className="mt-1 text-sm text-ink-3">للحالات العاجلة واستعادة الحسابات.</p>
            <a href={`tel:${settings.phone}`} dir="ltr" className="btn btn-outline mt-4 text-sm">
              {settings.phone}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
