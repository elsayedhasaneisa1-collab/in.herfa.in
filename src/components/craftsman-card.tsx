import Link from "next/link";
import { CompareToggle } from "@/components/compare-bar";
import { Icon } from "@/components/icons";
import type { CraftsmanWithPlan } from "@/lib/data";
import { ratingValue } from "@/lib/utils";

export function Stars({ tenths, className = "" }: { tenths: number; className?: string }) {
  const rating = ratingValue(tenths);
  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      <Icon name="star" className="size-4 text-gold" filled />
      <span className="font-semibold">{rating.toFixed(1)}</span>
    </span>
  );
}

export function CraftsmanCard({
  craftsman,
  rank,
}: {
  craftsman: CraftsmanWithPlan;
  rank?: number;
}) {
  const availableNow = craftsman.availability?.availableNow !== false;

  return (
    <div className="card card-hover group flex flex-col overflow-hidden">
      <Link href={`/craftsmen/${craftsman.slug}`} className="block">
        <div className="relative h-40 overflow-hidden">
          {craftsman.coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={craftsman.coverUrl}
              alt={craftsman.name}
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              loading="lazy"
            />
          ) : (
            <div className="dotted h-full w-full bg-sand-2" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/15 to-transparent" />

          {rank ? (
            <span className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-sand font-display text-lg font-bold text-ink shadow-soft">
              {rank}
            </span>
          ) : null}

          <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
            {craftsman.verified ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-ink/85 px-2.5 py-1 text-[11px] font-semibold text-sand backdrop-blur">
                <Icon name="shield" className="size-3.5 text-clay-2" />
                موثّق
              </span>
            ) : null}
            {typeof craftsman.distanceKm === "number" ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-sand/95 px-2.5 py-1 text-[11px] font-bold text-ink">
                <Icon name="compass" className="size-3.5 text-teal" />
                يبعد {craftsman.distanceKm} كم
              </span>
            ) : null}
          </div>

          <div className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="size-12 overflow-hidden rounded-xl border-2 border-sand bg-sand">
                {craftsman.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={craftsman.avatarUrl}
                    alt={craftsman.name}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : null}
              </div>
              <div>
                <p className="font-display text-lg font-bold leading-tight text-sand">
                  {craftsman.name}
                </p>
                <p className="text-[12px] text-sand/80">
                  {craftsman.craft} • {craftsman.city}
                  {craftsman.area ? ` (${craftsman.area})` : ""}
                </p>
              </div>
            </div>
            <span className="rounded-full bg-sand/95 px-2.5 py-1 text-[11px] font-bold text-ink">
              {craftsman.accountType === "company"
                ? "مؤسسة معتمدة"
                : craftsman.planBadge || craftsman.planName}
            </span>
          </div>
        </div>
      </Link>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <Link href={`/craftsmen/${craftsman.slug}`} className="block">
          <p className="line-clamp-2 text-[13px] leading-6 text-ink-2">{craftsman.bio}</p>
        </Link>

        <div className="flex flex-wrap items-center gap-3 text-[12px] text-ink-3">
          <Stars tenths={craftsman.ratingTenths} />
          <span className="flex items-center gap-1">
            <Icon name="briefcase" className="size-3.5" />
            {craftsman.jobsDone} شغل
          </span>
          <span className="flex items-center gap-1">
            <Icon name="clock" className="size-3.5" />
            {craftsman.yearsExperience} سنة خبرة
          </span>
          {availableNow ? (
            <span className="inline-flex items-center gap-1 text-olive">
              <span className="size-1.5 rounded-full bg-olive" />
              متاح
            </span>
          ) : null}
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-ink/10 pt-3">
          <div>
            <span className="text-[13px] font-semibold">
              يبدأ من {craftsman.priceFrom.toLocaleString("ar-EG")} ج.م
            </span>
          </div>
          <div className="flex items-center gap-2">
            <CompareToggle slug={craftsman.slug} name={craftsman.name} />
            <Link
              href={`/craftsmen/${craftsman.slug}`}
              className="inline-flex items-center gap-1 text-[13px] font-semibold text-clay"
            >
              الملف
              <Icon
                name="arrowLeft"
                className="size-4 transition-transform duration-300 group-hover:-translate-x-1"
              />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
