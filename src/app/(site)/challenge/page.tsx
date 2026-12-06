import type { Metadata } from "next";
import Link from "next/link";
import { Icon, IconBadge } from "@/components/icons";
import { getMonthlyChallenge } from "@/lib/safe-data";
import { craftIcon } from "@/lib/design";

export const metadata: Metadata = {
  title: "تحدي أفضل حرفي",
  description: "مسابقة شهرية لأفضل الحرفيين حسب تقييمات العملاء وجودة الأعمال وسرعة الرد.",
  alternates: { canonical: "/challenge" },
};

export const revalidate = 300;

export default async function ChallengePage() {
  const board = await getMonthlyChallenge(10);
  const month = new Date().toLocaleDateString("ar-EG-u-nu-latn", { month: "long", year: "numeric" });
  const maxScore = Math.max(...board.map((b) => b.score), 1);

  return (
    <section className="shell py-14">
      <div className="text-center">
        <h1 className="mt-3 text-4xl sm:text-5xl">لوحة شرف {month}</h1>
        <p className="mx-auto mt-3 max-w-2xl leading-8 text-ink-2">
          الترتيب بيتحسب تلقائياً من تقييمات العملاء الموثّقة × عدد الأعمال المكتملة وسرعة
          الاستجابة.
        </p>
      </div>

      {/* Top 3 Champions Podium */}
      <div className="mt-10 grid items-end gap-5 sm:grid-cols-3">
        {board.slice(0, 3).map((c, i) => {
          const isFirst = i === 0;
          return (
            <Link
              key={c.id}
              href={`/craftsmen/${c.slug}`}
              className={`card card-hover relative flex flex-col items-center p-6 text-center ${
                isFirst
                  ? "border-2 border-gold bg-gradient-to-b from-gold/15 to-transparent sm:-translate-y-3"
                  : ""
              }`}
            >
              <span
                className={`absolute right-4 top-4 grid size-9 place-items-center rounded-full font-display text-lg font-bold ${
                  isFirst ? "bg-gold text-ink shadow-soft" : "bg-ink/10 text-ink"
                }`}
              >
                {i + 1}
              </span>
              <Icon
                name={isFirst ? "crown" : "medal"}
                className={`size-10 ${isFirst ? "text-gold" : "text-clay"}`}
              />
              <div className="relative mt-3 size-20 overflow-hidden rounded-2xl border-2 border-gold/50 shadow-soft">
                {c.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.avatarUrl} alt={c.name} className="h-full w-full object-cover" />
                ) : null}
              </div>
              <p className="mt-3 font-display text-xl font-bold">{c.name}</p>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-3">
                <Icon name={craftIcon(c.craft)} className="size-3.5 text-clay" />
                {c.craft} • {c.city}
              </p>
              <div className="mt-3 flex items-center gap-2 rounded-full bg-clay/10 px-3 py-1 text-xs font-bold text-clay">
                <span className="inline-flex items-center gap-1">{(c.ratingTenths / 10).toFixed(1)} <Icon name="star" className="inline size-3.5 text-gold" filled /></span>
                <span>•</span>
                <span>{c.jobsDone} عمل مكتمل</span>
              </div>
              <p className="mt-2 text-xs font-semibold text-ink-2">
                نقاط التحدي: {c.score.toLocaleString("ar-EG-u-nu-latn")} نقطة
              </p>
            </Link>
          );
        })}
      </div>

      {/* Full Leaderboard with Progress Bars */}
      <div className="card mt-10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead>
              <tr className="border-b border-ink/10 bg-sand-2 text-xs text-ink-3">
                <th className="p-3.5">#</th>
                <th className="p-3.5">الحرفي</th>
                <th className="p-3.5">التخصص</th>
                <th className="p-3.5">التقييم</th>
                <th className="p-3.5">أعمال مكتملة</th>
                <th className="p-3.5">مؤشر النقاط</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {board.map((c) => {
                const pct = Math.max(15, Math.round((c.score / maxScore) * 100));
                return (
                  <tr key={c.id} className="transition-colors hover:bg-ink/4">
                    <td className="p-3.5 font-display text-base font-bold">{c.rank}</td>
                    <td className="p-3.5">
                      <Link
                        href={`/craftsmen/${c.slug}`}
                        className="flex items-center gap-2.5 font-semibold hover:text-clay"
                      >
                        <IconBadge name={craftIcon(c.craft)} size="sm" tone="auto" />
                        <span>{c.name}</span>
                      </Link>
                    </td>
                    <td className="p-3.5 text-ink-2">{c.craft}</td>
                    <td className="p-3.5 font-semibold text-gold">
                      {(c.ratingTenths / 10).toFixed(1)} <Icon name="star" className="inline size-3.5 text-gold" filled />
                    </td>
                    <td className="p-3.5">{c.jobsDone}</td>
                    <td className="min-w-44 p-3.5">
                      <div className="flex items-center gap-2">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-ink/10">
                          <div
                            className="h-full rounded-full bg-gradient-to-l from-clay to-gold"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold text-clay">
                          {c.score.toLocaleString("ar-EG-u-nu-latn")}
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        <div className="card p-6">
          <h2 className="flex items-center gap-2 text-xl">
            <Icon name="medal" className="size-5 text-gold" />
            حائط الإنجازات والشارات
          </h2>
          <p className="mt-2 text-sm leading-7 text-ink-2">
            كل حرفي بيجمع شارات إنجاز بتظهر في ملفه تلقائياً: إتمام 100 طلب، 50 تقييم إيجابي، 3
            سنين خبرة، هوية موثّقة، الأعلى تقييماً، والأسرع استجابة للعملاء.
          </p>
        </div>
        <div className="card bg-ink p-6 text-sand">
          <h2 className="text-xl">صوتك بيصنع لوحة الشرف</h2>
          <p className="mt-2 text-sm leading-7 text-sand/70">
            اشتغلت مع حرفي شاطر؟ قيّمه بعد انتهاء الخدمة — تقييمك الحقيقي هو اللي بيرفعه في الترتيب
            وبيساعد غيرك يختار صح.
          </p>
          <Link href="/craftsmen?sort=top" className="btn btn-clay mt-4 text-sm">
            <Icon name="star" className="size-4" />
            شوف الأعلى تقييماً
          </Link>
        </div>
      </div>
    </section>
  );
}
