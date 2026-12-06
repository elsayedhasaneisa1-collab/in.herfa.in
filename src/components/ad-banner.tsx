"use client";

import Link from "next/link";
import { trackAdClickAction } from "@/app/actions/public";
import { Icon } from "@/components/icons";
import type { AdRow } from "@/db/schema";

export function AdBanner({ ad }: { ad: AdRow }) {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-ink/15 bg-[#fffdf8] p-5 shadow-soft sm:p-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          {ad.imageUrl ? (
            <div className="size-20 shrink-0 overflow-hidden rounded-2xl border border-ink/10 bg-sand-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={ad.imageUrl} alt={ad.advertiserName} className="h-full w-full object-cover" loading="lazy" />
            </div>
          ) : (
            <div className="grid size-20 shrink-0 place-items-center rounded-2xl bg-clay/10 text-clay">
              <Icon name="megaphone" className="size-8" />
            </div>
          )}

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="chip border-gold/40 bg-gold/15 text-[10px] font-bold">
                <Icon name="megaphone" className="size-3 text-clay" />
                {ad.badge || "إعلان مموّل"}
              </span>
              <span className="text-xs font-semibold text-ink-3">{ad.advertiserName}</span>
            </div>
            <h3 className="mt-1.5 text-lg sm:text-xl">{ad.title}</h3>
            <p className="mt-1 max-w-2xl text-sm text-ink-2">{ad.description}</p>
          </div>
        </div>

        <Link
          href={ad.linkUrl || "/craftsmen"}
          onClick={() => {
            void trackAdClickAction(ad.id);
          }}
          className="btn btn-primary shrink-0 text-sm"
        >
          {ad.ctaLabel || "تصفح العرض"}
          <Icon name="arrowLeft" className="size-4" />
        </Link>
      </div>
    </div>
  );
}
