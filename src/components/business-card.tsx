import { ICON_SVG, Icon } from "@/components/icons";
import { fontByKey } from "@/lib/design";
import { truncate } from "@/lib/utils";
import { buildQrMatrix, cardQrUrl } from "@/lib/qr";
import { SITE_HOST } from "@/lib/site-url";

export type CardData = {
  name: string;
  craft: string;
  city: string;
  area?: string;
  phone: string;
  bio: string;
  avatarUrl: string;
  ratingTenths: number;
  reviewsCount: number;
  jobsDone: number;
  slug: string;
  planName?: string;
  planBadge?: string;
};

export type CardStyle = {
  template: string;
  bgStart: string;
  bgEnd: string;
  accent: string;
  textColor: string;
  font: string;
  icon: string;
  pattern: string;
  tagline: string;
  showPhone: boolean;
  showLocation: boolean;
  showRating: boolean;
};

export const DEFAULT_CARD_STYLE: CardStyle = {
  template: "atelier",
  bgStart: "#1b1611",
  bgEnd: "#2e2418",
  accent: "#e0714c",
  textColor: "#f7f2e8",
  font: "reem",
  icon: "hammer",
  pattern: "dots",
  tagline: "",
  showPhone: true,
  showLocation: true,
  showRating: true,
};

/** Real QR for a craftsman profile (kept under the old name for existing imports). */
export function buildSlugQrMatrix(slug: string): boolean[][] {
  return buildQrMatrix(cardQrUrl(slug));
}

export function patternBackground(pattern: string, accent: string) {
  switch (pattern) {
    case "grid":
      return {
        backgroundImage: `linear-gradient(color-mix(in oklab, ${accent} 22%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in oklab, ${accent} 22%, transparent) 1px, transparent 1px)`,
        backgroundSize: "34px 34px",
      };
    case "arc":
      return {
        backgroundImage: `repeating-radial-gradient(circle at 100% 0%, color-mix(in oklab, ${accent} 26%, transparent) 0 1.5px, transparent 1.5px 26px)`,
      };
    case "none":
      return { backgroundImage: "none" };
    default:
      return {
        backgroundImage: `radial-gradient(color-mix(in oklab, ${accent} 40%, transparent) 1.6px, transparent 1.6px)`,
        backgroundSize: "22px 22px",
      };
  }
}

export function BusinessCard({
  data,
  style,
  className = "",
  compact = false,
}: {
  data: CardData;
  style: CardStyle;
  className?: string;
  compact?: boolean;
}) {
  const family = fontByKey(style.font).family;
  const pattern = patternBackground(style.pattern, style.accent);
  const tagline = style.tagline || data.bio;
  const rating = (data.ratingTenths / 10).toFixed(1);
  const qrMatrix = buildSlugQrMatrix(data.slug || "hirfati");

  return (
    <div
      className={`relative isolate w-full min-w-0 max-w-full overflow-hidden rounded-[28px] border border-black/10 shadow-pop ${className}`}
      style={{
        background: `linear-gradient(150deg, ${style.bgStart} 0%, ${style.bgEnd} 100%)`,
        color: style.textColor,
        fontFamily: family,
      }}
    >
      <div className="absolute inset-0 -z-10 opacity-70" style={pattern} />
      <div
        className="absolute -left-16 -top-20 -z-10 size-64 rounded-full blur-3xl"
        style={{ background: style.accent, opacity: 0.28 }}
      />
      <div
        className="absolute -bottom-24 -right-16 -z-10 size-72 rounded-full blur-3xl"
        style={{ background: style.accent, opacity: 0.18 }}
      />

      <div className={`flex h-full min-w-0 flex-col ${compact ? "gap-3 p-4" : "gap-5 p-6"}`}>
        <div className="flex min-w-0 items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-[11px] font-semibold tracking-wide opacity-80">
            <span
              className="grid size-7 place-items-center rounded-full"
              style={{ background: style.accent, color: style.bgStart }}
            >
              <Icon name={style.icon} className="size-4" strokeWidth={2} />
            </span>
            حِرفتي
          </span>
          {data.planBadge ? (
            <span
              className="rounded-full px-2.5 py-1 text-[11px] font-bold"
              style={{ background: style.accent, color: style.bgStart }}
            >
              {data.planBadge}
            </span>
          ) : null}
        </div>

        <div className="flex min-w-0 items-center gap-3">
          <div
            className="size-16 shrink-0 overflow-hidden rounded-2xl border-2"
            style={{ borderColor: style.accent }}
          >
            {data.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={data.avatarUrl}
                alt={data.name}
                className="h-full w-full object-cover"
                crossOrigin="anonymous"
              />
            ) : (
              <div
                className="grid h-full w-full place-items-center text-xl font-bold"
                style={{ background: style.accent, color: style.bgStart }}
              >
                {data.name.slice(0, 1)}
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold" style={{ color: style.accent }}>
              {data.craft}
            </p>
            <p className="truncate text-lg font-bold leading-tight">{data.name}</p>
            <p className="truncate text-[11px] opacity-70">
              {data.city}
              {data.area ? ` • ${data.area}` : ""}
            </p>
          </div>
          {!compact ? (
            <a
              href={cardQrUrl(data.slug)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="QR — افتح صفحة الحرفي"
              className="shrink-0 rounded-xl bg-white p-1 shadow-2xs"
              title={cardQrUrl(data.slug)}
            >
              {/* real, scannable QR → short profile link; dark-on-white for reliable scanning */}
              <svg
                viewBox={`0 0 ${qrMatrix.length} ${qrMatrix.length}`}
                className="size-14"
                shapeRendering="crispEdges"
                role="img"
                aria-label={`QR: ${cardQrUrl(data.slug)}`}
              >
                <path
                  fill="#111111"
                  d={qrMatrix
                    .map((row, r) => row.map((cell, c) => (cell ? `M${c} ${r}h1v1h-1z` : "")).join(""))
                    .join("")}
                />
              </svg>
            </a>
          ) : null}
        </div>

        <p
          className={`text-[13px] leading-6 opacity-85 ${compact ? "line-clamp-2" : "line-clamp-3"}`}
        >
          {truncate(tagline, compact ? 70 : 130)}
        </p>

        <div className="mt-auto min-w-0 space-y-2 border-t border-white/15 pt-3 text-[11px] [&>div]:min-w-0 [&>div]:gap-2">
          <div className="flex items-center justify-between">
            {style.showPhone && data.phone ? (
              <span className="flex items-center gap-1.5 opacity-90" dir="ltr">
                <Icon name="phone" className="size-3.5" />
                <span dir="ltr">{data.phone}</span>
              </span>
            ) : (
              <span />
            )}
            {style.showLocation ? (
              <span className="flex min-w-0 items-center gap-1.5 truncate opacity-90">
                <Icon name="pin" className="size-3.5 shrink-0" />
                {data.city}
              </span>
            ) : null}
          </div>
          <div className="flex items-center justify-between opacity-75">
            {style.showRating ? (
              <span className="flex items-center gap-1">
                <Icon name="star" className="size-3.5" filled />
                {rating} ({data.reviewsCount} تقييم)
              </span>
            ) : (
              <span />
            )}
            <span dir="ltr" className="min-w-0 max-w-[58%] truncate tracking-tight">
              {SITE_HOST}/craftsmen/{data.slug}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function cardMarkup(style: CardStyle, size = 24) {
  const markup = ICON_SVG[style.icon] ?? ICON_SVG.tools;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${style.accent}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${markup}</svg>`;
}
