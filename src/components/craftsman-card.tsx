import Link from "next/link";
import { CompareToggle } from "@/components/compare-bar";
import { Icon } from "@/components/icons";
import { defaultCraftAvatar } from "@/lib/design";
import type { CraftsmanWithPlan } from "@/lib/data";
import { craftIcon } from "@/lib/design";
import { ratingValue, whatsappLink } from "@/lib/utils";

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
  const specialtyIcon = craftIcon(craftsman.craft);
  const waPhone = craftsman.whatsapp || craftsman.phone;

  return (
    <div className="card card-hover group flex flex-col overflow-hidden">
      <Link href={`/craftsmen/${craftsman.slug}`} className="block">
        <div className="relative h-44 overflow-hidden">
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
          <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/25 to-transparent" />

          {rank ? (
            <span className="absolute right-3 top-3 grid size-9 place-items-center rounded-full border border-ink/15 bg-sand font-display text-lg font-bold text-ink shadow-soft">
              {rank}
            </span>
          ) : null}

          <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
            {craftsman.verified ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-sand/20 bg-ink/85 px-2.5 py-1 text-micro font-semibold text-sand backdrop-blur-md">
                <Icon name="shield" className="size-3.5 text-clay-2" />
                موثّق
              </span>
            ) : null}
            {typeof craftsman.distanceKm === "number" ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-sand/95 px-2.5 py-1 text-micro font-bold text-ink shadow-2xs">
                <Icon name="compass" className="size-3.5 text-teal" />
                يبعد {craftsman.distanceKm} كم
              </span>
            ) : null}
          </div>

          <div className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="size-12 shrink-0 overflow-hidden rounded-xl border-2 border-sand bg-sand shadow-soft">
                {true ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={craftsman.avatarUrl || defaultCraftAvatar(craftsman.craft)}
                    alt={craftsman.name}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : null}
              </div>
              <div className="min-w-0">
                <p className="truncate font-display text-lg font-bold leading-tight text-sand">
                  {craftsman.name}
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-sand/85">
                  <Icon name={specialtyIcon} className="size-3.5 text-clay-2" />
                  <span>{craftsman.craft}</span>
                  <span className="text-sand/40">•</span>
                  <Icon name="pin" className="size-3 text-sand/70" />
                  <span className="truncate">
                    {craftsman.city}
                    {craftsman.area ? ` (${craftsman.area})` : ""}
                  </span>
                </p>
              </div>
            </div>
            {/* subscription tier (free/paid) is private — only the account owner sees it, in the dashboard */}
            {craftsman.accountType === "company" ? (
              <span className="shrink-0 rounded-full bg-sand/95 px-2.5 py-1 text-micro font-bold text-ink shadow-2xs">
                مؤسسة معتمدة
              </span>
            ) : null}
          </div>
        </div>
      </Link>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <Link href={`/craftsmen/${craftsman.slug}`} className="block">
          <p className="line-clamp-2 text-xs leading-6 text-ink-2">{craftsman.bio}</p>
        </Link>

        <div className="flex flex-wrap items-center gap-2.5 text-xs text-ink-3">
          <Stars tenths={craftsman.ratingTenths} />
          <span className="inline-flex items-center gap-1 rounded-md bg-ink/5 px-2 py-0.5">
            <Icon name="briefcase" className="size-3.5 text-clay" />
            {craftsman.jobsDone} شغل
          </span>
          <span className="inline-flex items-center gap-1 rounded-md bg-ink/5 px-2 py-0.5">
            <Icon name="clock" className="size-3.5 text-teal" />
            {craftsman.yearsExperience} سنة
          </span>
          {craftsman.responseMinutes <= 60 ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-gold/12 px-2 py-0.5 font-medium text-[#8c5d11]">
              <Icon name="zap" className="size-3.5 text-gold" />
              رد ~{craftsman.responseMinutes} د
            </span>
          ) : null}
          {availableNow ? (
            <span className="inline-flex items-center gap-1 font-medium text-olive">
              <span className="size-1.5 rounded-full bg-olive" />
              متاح الآن
            </span>
          ) : null}
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-ink/10 pt-3">
          <div>
            <span className="block text-micro text-ink-3">بداية المعاينة / الخدمة</span>
            <span className="text-sm font-bold text-ink">
              {craftsman.priceFrom.toLocaleString("ar-EG-u-nu-latn")} ج.م
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {waPhone ? (
              <a
                href={whatsappLink(
                  waPhone,
                  `أهلاً ${craftsman.name}، شفت ملفك على منصة حِرفتي وعايز أستفسر عن خدمة ${craftsman.craft}.`,
                )}
                target="_blank"
                rel="noreferrer"
                title="تواصل عبر واتساب"
                aria-label="واتساب"
                className="grid size-8 place-items-center rounded-full border border-olive/30 bg-olive/10 text-olive transition-all hover:bg-olive hover:text-white"
              >
                <Icon name="whatsapp" className="size-4" />
              </a>
            ) : null}
            <CompareToggle slug={craftsman.slug} name={craftsman.name} />
            <Link
              href={`/craftsmen/${craftsman.slug}`}
              className="inline-flex items-center gap-1 rounded-full bg-clay/10 px-3 py-1.5 text-xs font-bold text-clay transition-colors hover:bg-clay hover:text-white"
            >
              الملف
              <Icon
                name="arrowLeft"
                className="size-3.5 transition-transform duration-300 group-hover:-translate-x-0.5"
              />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
