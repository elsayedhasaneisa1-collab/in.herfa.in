import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { PlanCard } from "@/components/plan-card";
import { Reveal } from "@/components/reveal";
import { cachedPlans } from "@/lib/cache";
import { PLAN_CATEGORIES } from "@/lib/design";

export const metadata: Metadata = {
  title: "الباقات والاشتراكات",
  description: "حسابات مجانية، اشتراكات احترافية، باقات ظهور مميز في النتائج، وباقات الشركات ومؤسسات الصيانة.",
};

const FAQ = [
  {
    q: "هل أقدر أبدأ مجاناً؟",
    a: "أيوه، خطة «المبتدئ» مجانية للأبد وتديك ملف شخصي كامل، بطاقة رقمية PNG، واستقبال طلبات العملاء.",
  },
  {
    q: "إيه الفرق بين باقة الحرفي وباقة الظهور المميز؟",
    a: "باقات الظهور المميز بتثبّت ملفك في أول نتائج البحث والتخصص وفي قسم الترشيحات الذكية بالرئيسية لزيادة الطلبات.",
  },
  {
    q: "عندكم باقات لشركات ومؤسسات الصيانة؟",
    a: "أيوه، باقة «مؤسسات الصيانة والشركات» مصممة للشركات اللي عندها فريق فنيين كامل بصلاحيات متعددة وتقارير أداء.",
  },
  {
    q: "إزاي أعلن عن محلي أو شركتي على المنصة؟",
    a: "من خلال مساحات الإعلانات المخصصة لمحلات العدد، الدهانات، والتوريدات في الرئيسية والدليل وسوق الخدمات.",
  },
];

export default async function PricingPage() {
  const plans = await cachedPlans(true);

  return (
    <>
      <section className="relative overflow-hidden border-b border-ink/10 bg-sand-2">
        <div className="pointer-events-none absolute -top-32 left-[-5%] size-[30rem] rounded-full bg-clay/12 blur-[120px]" />
        <div className="shell relative py-16 text-center">
          <span className="eyebrow">الباقات والاشتراكات</span>
          <h1 className="mx-auto mt-3 max-w-3xl text-4xl sm:text-5xl">
            باقات مرنة للحرفيين، الظهور المميز، وشركات الصيانة
          </h1>
          <p className="mx-auto mt-4 max-w-2xl leading-9 text-ink-2">
            ابدأ بحساب مجاني، رقي وقت ما تحب لظهور أعلى في نتائج البحث، أو اشترك في باقات الشركات
            والمؤسسات.
          </p>
        </div>
      </section>

      <section className="shell space-y-16 py-14">
        {PLAN_CATEGORIES.map((cat) => {
          const group = plans.filter((p) => (p.category || "craftsman") === cat.key);
          if (!group.length) return null;
          return (
            <div key={cat.key}>
              <div className="mb-6 flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-ink text-sand">
                  <Icon
                    name={cat.key === "company" ? "building" : cat.key === "featured" ? "zap" : "crown"}
                    className="size-5"
                  />
                </span>
                <h2 className="text-2xl sm:text-3xl">{cat.label}</h2>
              </div>
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {group.map((plan, index) => (
                  <Reveal key={plan.id} delay={index * 60}>
                    <PlanCard plan={plan} highlight={plan.featured} />
                  </Reveal>
                ))}
              </div>
            </div>
          );
        })}

        {/* Ads monetization block */}
        <div className="rounded-[2rem] border-2 border-ink bg-ink p-8 text-sand lg:p-12">
          <div className="grid items-center gap-8 lg:grid-cols-[1.3fr_0.7fr]">
            <div>
              <span className="chip border-sand/20 bg-sand/10 text-xs text-sand">
                <Icon name="megaphone" className="size-4 text-clay-2" />
                إعلانات المحلات والشركات
              </span>
              <h2 className="mt-4 text-3xl text-sand">عندك محل عدد، دهانات، أو شركة توريدات؟</h2>
              <p className="mt-3 leading-8 text-sand/75">
                اعرض منتجاتك وعروضك قدام آلاف العملاء والحرفيين يومياً في الصفحة الرئيسية، دليل
                الحرفيين، وسوق الطلبات بتكلفة مرنة ومتابعة نقرات دقيقة.
              </p>
            </div>
            <div className="flex flex-col gap-3">
              <Link href="/login" className="btn btn-clay w-full">
                احجز مساحة إعلانية الآن
              </Link>
              <Link href="/craftsmen" className="btn btn-white w-full">
                شاهد أماكن الإعلانات
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="shell pb-16">
        <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <span className="eyebrow">أسئلة متكررة</span>
            <h2 className="mt-3 text-3xl">كل حاجة تسأل عنها</h2>
            <p className="mt-3 text-ink-2">
              الباقات قابلة للتعديل والتخصيص بالكامل من إدارة المنصة.
            </p>
          </div>
          <div className="space-y-3">
            {FAQ.map((item) => (
              <details key={item.q} className="card group p-5">
                <summary className="flex cursor-pointer items-center justify-between gap-4 font-semibold">
                  {item.q}
                  <Icon
                    name="plus"
                    className="size-5 shrink-0 text-clay transition-transform duration-300 group-open:rotate-45"
                  />
                </summary>
                <p className="mt-3 leading-8 text-ink-2">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
