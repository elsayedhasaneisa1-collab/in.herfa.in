import type { Metadata } from "next";
import { JoinWizard } from "@/components/join-wizard";
import { cachedPlans } from "@/lib/cache";

export const metadata: Metadata = {
  title: "سجّل كحرفي",
  description: "سجّل مجاناً على حِرفة، اعمل ملف احترافي وبطاقة حرفي جاهزة للتحميل PNG.",
};

export default async function JoinPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const requested = typeof sp.plan === "string" ? sp.plan : "";
  const plans = (await cachedPlans(true)).filter(p=>p.slug==="starter");
  const defaultPlan = plans.some((p) => p.slug === requested) ? requested : plans[0]?.slug ?? "starter";

  return (
    <section className="shell py-12">
      <div className="mb-8">
        <span className="eyebrow">التسجيل</span>
        <h1 className="mt-3 text-4xl sm:text-5xl">انضم لأهل الصنعة على حِرفتي</h1>
        <p className="mt-3 max-w-2xl leading-9 text-ink-2">
          أربع خطوات بسيطة: بياناتك، بيانات حرفتك، خطة الاشتراك، وتصميم بطاقتك. تقدر تعدّل في أي
          حاجة بعدين من لوحة التحكم. فريقنا بيراجع بيانات الحساب قبل نشره؛ التفعيل مش شارة توثيق.
        </p>
      </div>

      <JoinWizard
        plans={plans.map((plan) => ({
          id: plan.id,
          name: plan.name,
          slug: plan.slug,
          price: plan.price,
          period: plan.period,
          tagline: plan.tagline,
          badge: plan.badge,
          accent: plan.accent,
          features: plan.features,
        }))}
        defaultPlan={defaultPlan}
      />
    </section>
  );
}
