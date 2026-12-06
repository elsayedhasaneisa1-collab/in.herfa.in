import Link from "next/link";
import { Icon } from "@/components/icons";

export type QuoteRowView = {
  quote: { id: number; price: number; duration: string; includesMaterials: boolean; status: string };
  craftsmanName: string;
  craftsmanSlug: string;
  craftsmanRating: number;
  craftsmanYears: number;
  craftsmanVerified: boolean;
};

export function QuoteCompare({ quotes }: { quotes: QuoteRowView[] }) {
  if (quotes.length < 2) return null;
  const cheapest = Math.min(...quotes.map((q) => q.quote.price));
  const bestRated = Math.max(...quotes.map((q) => q.craftsmanRating));

  return (
    <div className="card mt-4 overflow-x-auto">
      <p className="border-b border-ink/10 bg-sand-2 px-4 py-3 text-sm font-bold">
        <Icon name="scale" className="ms-1 inline size-4 text-clay" /> مقارنة العروض ({quotes.length})
      </p>
      <table className="w-full min-w-[560px] text-right text-sm">
        <thead>
          <tr className="border-b border-ink/10 text-xs text-ink-3">
            <th className="p-3">الحرفي</th>
            <th className="p-3">السعر</th>
            <th className="p-3">المدة</th>
            <th className="p-3">التقييم</th>
            <th className="p-3">الخبرة</th>
            <th className="p-3">الخامات</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-ink/10">
          {quotes.map((q) => (
            <tr key={q.quote.id} className={q.quote.status === "accepted" ? "bg-olive/10" : ""}>
              <td className="p-3">
                <Link href={`/craftsmen/${q.craftsmanSlug}`} className="font-semibold hover:text-clay">
                  {q.craftsmanName}
                </Link>
                {q.craftsmanVerified ? <Icon name="shield" className="ms-1 inline size-3.5 text-clay" /> : null}
              </td>
              <td className={`p-3 font-bold ${q.quote.price === cheapest ? "text-olive" : "text-clay"}`}>
                {q.quote.price.toLocaleString("ar-EG-u-nu-latn")} ج.م
                {q.quote.price === cheapest ? <span className="ms-1 text-micro">الأقل</span> : null}
              </td>
              <td className="p-3">{q.quote.duration || "حسب الاتفاق"}</td>
              <td className={`p-3 ${q.craftsmanRating === bestRated ? "font-bold text-olive" : ""}`}>
                <span className="inline-flex items-center gap-1">{(q.craftsmanRating / 10).toFixed(1)} <Icon name="star" className="inline size-3.5 text-gold" filled /></span>
              </td>
              <td className="p-3">{q.craftsmanYears} سنة</td>
              <td className="p-3">{q.quote.includesMaterials ? "شامل" : "مصنعية"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
