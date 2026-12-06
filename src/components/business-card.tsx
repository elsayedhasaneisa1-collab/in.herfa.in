import { ICON_SVG, Icon } from "@/components/icons";
import { fontByKey } from "@/lib/design";
import { truncate } from "@/lib/utils";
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

/** Deterministic 11x11 QR matrix derived from a slug or tracking code */
export function buildSlugQrMatrix(slug: string): boolean[][] {
  const size = 11;
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const placeFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        grid[r0 + r][c0 + c] = true;
      }
    }
    grid[r0 + 1][c0 + 1] = true;
  };
  placeFinder(0, 0);
  placeFinder(0, size - 3);
  placeFinder(size - 3, 0);

  let hash = 2166136261;
  for (let i = 0; i < slug.length; i++) {
    hash ^= slug.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inTopLeft = r < 4 && c < 4;
      const inTopRight = r < 4 && c >= size - 4;
      const inBottomLeft = r >= size - 4 && c < 4;
      if (inTopLeft || inTopRight || inBottomLeft) continue;
      hash ^= (r * 31 + c * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      grid[r][c] = Math.abs(hash) % 10 < 5;
    }
  }
  return grid;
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
      className={`relative isolate overflow-hidden rounded-[28px] border border-black/10 shadow-pop ${className}`}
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

      <div className={`flex h-full flex-col ${compact ? "gap-3 p-4" : "gap-5 p-6"}`}>
        <div className="flex items-center justify-between">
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
              className="rounded-full px-2.5 py-1 text-[10px] font-bold"
              style={{ background: style.accent, color: style.bgStart }}
            >
              {data.planBadge}
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-3">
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
            <div
              className="shrink-0 rounded-xl p-1.5 shadow-2xs"
              style={{ background: style.textColor, color: style.bgStart }}
              title={`https://${SITE_HOST}/craftsmen/${data.slug}`}
            >
              <svg viewBox="0 0 11 11" className="size-10" shapeRendering="crispEdges">
                {qrMatrix.map((row, r) =>
                  row.map((cell, c) =>
                    cell ? (
                      <rect
                        key={`${r}-${c}`}
                        x={c}
                        y={r}
                        width={1}
                        height={1}
                        fill={style.bgStart}
                      />
                    ) : null,
                  ),
                )}
              </svg>
            </div>
          ) : null}
        </div>

        <p
          className={`text-[13px] leading-6 opacity-85 ${compact ? "line-clamp-2" : "line-clamp-3"}`}
        >
          {truncate(tagline, compact ? 70 : 130)}
        </p>

        <div className="mt-auto space-y-2 border-t border-white/15 pt-3 text-[11px]">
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
              <span className="flex items-center gap-1.5 opacity-90">
                <Icon name="pin" className="size-3.5" />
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
            <span dir="ltr" className="max-w-[58%] truncate tracking-tight">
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
