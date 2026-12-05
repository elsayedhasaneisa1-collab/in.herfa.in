import type { Metadata } from "next";
import Link from "next/link";
import { CompareRedirectFromStorage } from "@/components/compare-client";
import { CompareToggle } from "@/components/compare-bar";
import { Icon } from "@/components/icons";
import { cachedTopRated } from "@/lib/cache";
import { getCraftsmenBySlugs } from "@/lib/data";
import { phoneLink, whatsappLink } from "@/lib/utils";

export const metadata: Metadata = {
  title: "مقارنة الحرفيين",
  description: "قارن بين الحرفيين في السعر والتقييم وسنين الخبرة والتوفر قبل ما تختار.",
};

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const rawSlugs = typeof sp.slugs === "string" ? sp.slugs : "";
  const slugs = rawSlugs
    .split(",")
    .map((s) => decodeURIComponent(s.trim()))
    .filter(Boolean);

  const [selected, suggested] = await Promise.all([
    getCraftsmenBySlugs(slugs),
    cachedTopRated(4),
  ]);

  const rows = selected.length ? selected : [];

  return (
    <section className="shell py-12">
      <CompareRedirectFromStorage hasSlugs={slugs.length > 0} />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow">المقارنة الذكية</span>
          <h1 className="mt-3 text-4xl sm:text-5xl">قارن بين الحرفيين</h1>
          <p className="mt-3 max-w-2xl leading-8 text-ink-2">
            شوف الفرق في السعر المبدئي، التقييم، سنين الخبرة، سرعة الرد، وحالة التوثيق جنباً لجنب.
          </p>
        </div>
        <Link href="/craftsmen" className="btn btn-outline">
          <Icon name="plus" className="size-4" />
          اختار حرفيين للمقارنة
        </Link>
      </div>

      {rows.length ? (
        <div className="card mt-8 overflow-x-auto">
          <table className="w-full min-w-[680px] text-right text-sm">
            <thead>
              <tr className="border-b border-ink/10 bg-sand-2">
                <th className="w-44 p-4 font-semibold text-ink-3">وجه المقارنة</th>
                {rows.map((c) => (
                  <th key={c.id} className="p-4 align-top">
                    <div className="flex items-center gap-3">
                      <div className="size-12 shrink-0 overflow-hidden rounded-xl border border-ink/15 bg-sand">
                        {c.avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={c.avatarUrl} alt={c.name} className="h-full w-full object-cover" />
                        ) : null}
                      </div>
                      <div className="min-w-0">
                        <Link
                          href={`/craftsmen/${c.slug}`}
                          className="block truncate font-display text-lg hover:text-clay"
                        >
                          {c.name}
                        </Link>
                        <p className="text-xs font-normal text-ink-3">
                          {c.craft} • {c.city}
                        </p>
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              <tr>
                <td className="p-4 font-semibold text-ink-2">السعر يبدأ من</td>
                {rows.map((c) => (
                  <td key={c.id} className="p-4 font-display text-lg text-clay">
                    {c.priceFrom.toLocaleString("ar-EG")} ج.م
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-ink-2">التقييم العام</td>
                {rows.map((c) => (
                  <td key={c.id} className="p-4">
                    <span className="inline-flex items-center gap-1 font-bold">
                      <Icon name="star" className="size-4 text-gold" filled />
                      {(c.ratingTenths / 10).toFixed(1)}
                    </span>
                    <span className="ms-1 text-xs text-ink-3">({c.reviewsCount} تقييم)</span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-ink-2">سنين الخبرة</td>
                {rows.map((c) => (
                  <td key={c.id} className="p-4 font-semibold">
                    {c.yearsExperience} سنة
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-ink-2">أعمال مكتملة</td>
                {rows.map((c) => (
                  <td key={c.id} className="p-4">
                    {c.jobsDone} شغل
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-ink-2">التوثيق</td>
                {rows.map((c) => (
                  <td key={c.id} className="p-4">
                    {c.verified ? (
                      <span className="chip border-olive/40 bg-olive/10 text-xs text-olive">
                        <Icon name="shield" className="size-3.5" />
                        موثّق
                      </span>
                    ) : (
                      <span className="text-xs text-ink-3">غير موثّق بعد</span>
                    )}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-ink-2">المحافظة والمنطقة</td>
                {rows.map((c) => (
                  <td key={c.id} className="p-4">
                    {c.city} {c.area ? `— ${c.area}` : ""}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-ink-2">التوفر وسرعة الرد</td>
                {rows.map((c) => (
                  <td key={c.id} className="p-4 text-xs">
                    <p className="font-semibold text-olive">
                      {c.availability?.availableNow !== false ? "متاح اليوم" : "مشغول حالياً"}
                    </p>
                    <p className="mt-1 text-ink-3">
                      {c.responseMinutes <= 30 ? "يرد خلال أقل من 30 دقيقة" : "يرد خلال ساعة"}
                    </p>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-ink-2">أهم الخدمات</td>
                {rows.map((c) => (
                  <td key={c.id} className="p-4 align-top">
                    <ul className="space-y-1.5 text-xs">
                      {c.services.slice(0, 3).map((s) => (
                        <li key={s.id} className="flex items-center justify-between gap-2">
                          <span className="truncate">{s.title}</span>
                          <span className="shrink-0 font-bold text-clay">
                            {s.price.toLocaleString("ar-EG")} ج.م
                          </span>
                        </li>
                      ))}
                      {!c.services.length ? <li className="text-ink-3">—</li> : null}
                    </ul>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-ink-2">الإجراء</td>
                {rows.map((c) => (
                  <td key={c.id} className="p-4">
                    <div className="flex flex-col gap-2">
                      <Link href={`/craftsmen/${c.slug}`} className="btn btn-clay px-3 py-2 text-xs">
                        اطلب الخدمة
                      </Link>
                      <div className="flex gap-2">
                        <a
                          href={whatsappLink(c.whatsapp || c.phone)}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-outline flex-1 px-2 py-1.5 text-xs"
                        >
                          واتساب
                        </a>
                        <a href={phoneLink(c.phone)} className="btn btn-ghost flex-1 px-2 py-1.5 text-xs">
                          اتصال
                        </a>
                      </div>
                      <CompareToggle slug={c.slug} name={c.name} />
                    </div>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mt-10 rounded-3xl border-2 border-dashed border-ink/15 p-10 text-center">
          <Icon name="scale" className="mx-auto size-10 text-clay" />
          <h2 className="mt-4 text-2xl">مفيش حرفيين في قائمة المقارنة لسه</h2>
          <p className="mx-auto mt-2 max-w-md text-ink-2">
            اضغط على زر «قارن» على بطاقة أي حرفي من الدليل، أو اختار مقارنة سريعة لأبرز الحرفيين:
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href={`/compare?slugs=${suggested.slice(0, 3).map((s) => encodeURIComponent(s.slug)).join(",")}`}
              className="btn btn-clay"
            >
              قارن بين أبرز 3 حرفيين الآن
            </Link>
            <Link href="/craftsmen" className="btn btn-outline">
              تصفح الدليل
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
