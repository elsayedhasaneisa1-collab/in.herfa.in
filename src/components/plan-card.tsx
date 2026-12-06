import Link from "next/link";
import { Icon } from "@/components/icons";
import type { PlanRow } from "@/lib/data";
import { contrastText } from "@/lib/security";

export function PlanCard({
  plan,
  highlight,
  ctaLabel,
}: {
  plan: PlanRow;
  highlight?: boolean;
  ctaLabel?: string;
}) {
  const price = plan.price === 0 ? "مجاناً" : `${plan.price.toLocaleString("ar-EG-u-nu-latn")} ج.م`;
  const period = plan.price === 0 ? "للأبد" : plan.period === "year" ? "في السنة" : "في الشهر";

  return (
    <div
      className={`relative flex h-full flex-col rounded-3xl border-2 p-6 transition-transform duration-300 hover:-translate-y-1.5 ${
        highlight
          ? "border-clay bg-ink text-sand shadow-pop"
          : "border-ink/12 bg-[#fffdf8] text-ink shadow-soft"
      }`}
    >
      {plan.badge ? (
        <span
          className="absolute -top-3 right-6 rounded-full px-3 py-1 text-[11px] font-bold"
          style={{
            background: plan.accent,
            color: contrastText(plan.accent),
          }}
        >
          {plan.badge}
        </span>
      ) : null}

      <h3 className="text-2xl">{plan.name}</h3>
      <p className={`mt-1 text-sm ${highlight ? "text-sand/70" : "text-ink-3"}`}>{plan.tagline}</p>

      <div className="mt-5 flex items-end gap-2">
        <span className="stat-num text-4xl">{price}</span>
        <span className={`pb-1 text-xs ${highlight ? "text-sand/60" : "text-ink-3"}`}>{period}</span>
      </div>

      <ul className="mt-5 space-y-2.5 text-sm">
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-start gap-2">
            <Icon
              name="check"
              className={`mt-0.5 size-4 shrink-0 ${highlight ? "text-clay-2" : "text-clay"}`}
              strokeWidth={2.4}
            />
            <span className={highlight ? "text-sand/85" : "text-ink-2"}>{feature}</span>
          </li>
        ))}
      </ul>

      <div className="mt-6 flex flex-wrap gap-2 text-[11px]">
        <span className="rounded-full border border-current/20 px-2.5 py-1 opacity-70">
          {plan.maxPhotos} صورة
        </span>
        <span className="rounded-full border border-current/20 px-2.5 py-1 opacity-70">
          {plan.maxServices} خدمة
        </span>
        <span className="rounded-full border border-current/20 px-2.5 py-1 opacity-70">
          {plan.teamSeats} عضو طاقم
        </span>
      </div>

      <Link
        href={`/join?plan=${plan.slug}`}
        className={`mt-6 w-full ${highlight ? "btn btn-clay" : "btn btn-primary"}`}
      >
        {ctaLabel ?? (plan.price === 0 ? "ابدأ مجاناً" : "اشترك دلوقتي")}
      </Link>
    </div>
  );
}
