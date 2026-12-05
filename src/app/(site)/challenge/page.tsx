import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { getMonthlyChallenge } from "@/lib/data";

export const metadata: Metadata = {
  title: "تحدي أفضل حرفي",
  description: "مسابقة شهرية لأفضل الحرفيين حسب تقييمات العملاء وجودة الأعمال وسرعة الرد.",
  alternates: { canonical: "/challenge" },
};

export const revalidate = 300;

export default async function ChallengePage() {
  const board = await getMonthlyChallenge(10);
  const month = new Date().toLocaleDateString("ar-EG", { month: "long", year: "numeric" });

  return (
    <section className="shell py-14">
      <div className="text-center">
        <span className="eyebrow justify-center">تحدي أفضل حرفي</span>
        <h1 className="mt-3 text-4xl sm:text-5xl">لوحة شرف {month}</h1>
        <p className="mx-auto mt-3 max-w-2xl leading-8 text-ink-2">
          الترتيب بيتحسب من تقييمات العملاء × عدد التقييمات + سجل الأعمال المنفذة. بيتحدث تلقائياً
          وكل حرفي موثّق داخل التحدي.
        </p>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        {board.slice(0, 3).map((c, i) => (
          <Link
            key={c.id}
            href={`/craftsmen/${c.slug}`}
            className={`card card-hover relative p-6 text-center ${i === 0 ? "border-gold bg-gold/10" : ""}`}
          >
            <span className="absolute right-4 top-4 font-display text-3xl text-ink/15">{i + 1}</span>
            <Icon name={i === 0 ? "crown" : "medal"} className={`mx-auto size-10 ${i === 0 ? "text-gold" : "text-clay"}`} />
            <div className="mx-auto mt-3 size-16 overflow-hidden rounded-2xl border-2 border-ink/10">
              {c.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={c.avatarUrl} alt={c.name} className="h-full w-full object-cover" />
              ) : null}
            </div>
            <p className="mt-3 font-display text-xl">{c.name}</p>
            <p className="text-xs text-ink-3">{c.craft} • {c.city}</p>
            <p className="mt-2 font-bold text-clay">{(c.ratingTenths / 10).toFixed(1)} ★ • {c.jobsDone} عمل</p>
            <p className="mt-1 text-[11px] text-ink-3">نقاط التحدي: {c.score.toLocaleString("ar-EG")}</p>
          </Link>
        ))}
      </div>

      <div className="card mt-8 overflow-hidden">
        <table className="w-full text-right text-sm">
          <thead>
            <tr className="border-b border-ink/10 bg-sand-2 text-xs text-ink-3">
              <th className="p-3">#</th>
              <th className="p-3">الحرفي</th>
              <th className="p-3">التخصص</th>
              <th className="p-3">التقييم</th>
              <th className="p-3">أعمال</th>
              <th className="p-3">النقاط</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10">
            {board.map((c) => (
              <tr key={c.id}>
                <td className="p-3 font-bold">{c.rank}</td>
                <td className="p-3">
                  <Link href={`/craftsmen/${c.slug}`} className="font-semibold hover:text-clay">
                    {c.name}
                  </Link>
                </td>
                <td className="p-3 text-ink-2">{c.craft}</td>
                <td className="p-3">{(c.ratingTenths / 10).toFixed(1)} ★</td>
                <td className="p-3">{c.jobsDone}</td>
                <td className="p-3 font-bold text-clay">{c.score.toLocaleString("ar-EG")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        <div className="card p-6">
          <h2 className="text-xl">حائط الإنجازات</h2>
          <p className="mt-2 text-sm leading-7 text-ink-2">
            كل حرفي بيجمع شارات إنجاز بتظهر في ملفه: إتمام 100 طلب، 50 تقييم إيجابي، 3 سنين خبرة،
            هوية موثّقة، الأعلى تقييماً، والأكثر التزاماً بالمواعيد.
          </p>
        </div>
        <div className="card bg-ink p-6 text-sand">
          <h2 className="text-xl">عايز تدخل التحدي؟</h2>
          <p className="mt-2 text-sm leading-7 text-sand/70">
            سجّل كحرفي، وثّق حسابك، وكمّل طلبات بتقييمات حقيقية — وهتلاقي اسمك على لوحة الشرف.
          </p>
          <Link href="/join" className="btn btn-clay mt-4 text-sm">
            انضم كحرفي
          </Link>
        </div>
      </div>
    </section>
  );
}
