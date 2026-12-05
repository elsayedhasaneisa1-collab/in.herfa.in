"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";

export function BeforeAfterSlider({
  beforeUrl,
  afterUrl,
  caption,
}: {
  beforeUrl: string;
  afterUrl: string;
  caption?: string;
}) {
  const [pos, setPos] = useState(50);

  return (
    <div
      className="group relative aspect-square select-none overflow-hidden rounded-2xl border border-ink/12 bg-ink shadow-soft"
      dir="ltr"
    >
      {/* After Image (Full background) */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={afterUrl}
        alt={caption || "بعد التنفيذ"}
        className="h-full w-full object-cover"
        loading="lazy"
        draggable={false}
      />

      {/* Before Image (Clipped by slider position) */}
      <div
        className="absolute inset-0 overflow-hidden"
        style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={beforeUrl}
          alt="قبل التنفيذ"
          className="h-full w-full object-cover"
          loading="lazy"
          draggable={false}
        />
      </div>

      {/* Divider Line & Handle */}
      <div
        className="pointer-events-none absolute inset-y-0 z-10 w-0.5 bg-sand shadow-[0_0_12px_rgba(0,0,0,0.65)]"
        style={{ left: `${pos}%` }}
      >
        <span className="absolute left-1/2 top-1/2 grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-ink bg-sand text-ink shadow-pop transition-transform group-hover:scale-110">
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="m9 7-5 5 5 5M15 7l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </div>

      {/* Labels */}
      <div className="pointer-events-none absolute inset-x-2.5 top-2.5 z-10 flex justify-between text-[10px] font-bold text-sand">
        <span className="rounded-full bg-ink/80 px-2.5 py-0.5 backdrop-blur-xs">قبل</span>
        <span className="rounded-full bg-olive/90 px-2.5 py-0.5 backdrop-blur-xs">بعد</span>
      </div>

      {caption ? (
        <span
          dir="rtl"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-ink/90 via-ink/60 to-transparent px-3 pt-4 pb-2 text-[11px] font-medium text-sand"
        >
          {caption}
        </span>
      ) : null}

      {/* Invisible Range Input for smooth touch & mouse dragging */}
      <input
        type="range"
        min={5}
        max={95}
        value={pos}
        aria-label="مقارنة قبل وبعد"
        onChange={(e) => setPos(Number(e.target.value))}
        className="absolute inset-0 z-20 h-full w-full cursor-ew-resize opacity-0"
      />
    </div>
  );
}

export function GalleryPhotoCard({
  url,
  caption,
}: {
  url: string;
  caption?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group relative aspect-square w-full overflow-hidden rounded-2xl border border-ink/10 text-right shadow-2xs"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt={caption || "شغل الحرفي"}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
          loading="lazy"
        />
        <span className="absolute left-2.5 top-2.5 grid size-8 place-items-center rounded-full bg-ink/70 text-sand opacity-0 backdrop-blur-xs transition-opacity group-hover:opacity-100">
          <Icon name="eye" className="size-4" />
        </span>
        {caption ? (
          <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/85 via-ink/50 to-transparent px-3 pt-4 pb-2 text-[11px] text-sand">
            {caption}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-ink/85 p-4 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <div
            className="relative max-h-[88vh] max-w-3xl overflow-hidden rounded-3xl border border-sand/20 bg-ink shadow-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="إغلاق"
              className="absolute left-3 top-3 z-10 grid size-10 place-items-center rounded-full bg-ink/80 text-sand transition-colors hover:bg-clay"
            >
              <Icon name="close" className="size-5" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={url}
              alt={caption || "شغل الحرفي"}
              className="max-h-[80vh] w-auto object-contain"
            />
            {caption ? (
              <div className="border-t border-sand/10 bg-ink px-5 py-3 text-sm text-sand">
                {caption}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
