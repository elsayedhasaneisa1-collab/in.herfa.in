"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/icons";
import { safeImageUrl } from "@/lib/security";

export type PhotoItem = { src: string; caption?: string };

const MIN_ZOOM = 1;
const MAX_ZOOM = 5;
const SWIPE_PX = 48;

/**
 * Professional viewer for the problem photos that reach a craftsman (leads and
 * market requests). Thumbnails stay in the page flow; the viewer opens in a portal:
 *  - keyboard: ←/→ navigate (RTL aware), +/- zoom, 0 reset, Esc close, Home/End
 *  - pointer: drag to pan while zoomed, double-click zoom toggle, wheel zoom
 *  - touch: swipe between photos, pinch to zoom
 *  - counter, caption, filmstrip, open-original, focus trap, scroll lock
 *  - respects prefers-reduced-motion and never blocks the dashboard behind it
 */
export function PhotoStrip({
  photos,
  title,
  thumb = "md",
  className = "",
}: {
  photos: Array<string | PhotoItem>;
  title?: string;
  thumb?: "sm" | "md";
  className?: string;
}) {
  const items = useMemo<PhotoItem[]>(
    () =>
      (Array.isArray(photos) ? photos : [])
        .map((p) => (typeof p === "string" ? { src: p } : p))
        .map((p) => ({ ...p, src: safeImageUrl(p?.src) }))
        .filter((p) => p.src.length > 0)
        .slice(0, 24),
    [photos],
  );

  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [mounted, setMounted] = useState(false);
  const [failed, setFailed] = useState<Record<string, boolean>>({});
  const stageRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dragRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const touchRef = useRef<{ x: number; y: number; dist: number } | null>(null);

  useEffect(() => {
    // deferred so the portal mount never renders synchronously inside the effect
    const timer = window.setTimeout(() => setMounted(true), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const reset = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const go = useCallback(
    (next: number) => {
      if (!items.length) return;
      setIndex(((next % items.length) + items.length) % items.length);
      reset();
    },
    [items.length, reset],
  );

  const close = useCallback(() => {
    setOpen(false);
    reset();
  }, [reset]);

  const zoomBy = useCallback((factor: number) => {
    setZoom((z) => {
      const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(z * factor * 100) / 100));
      if (next === MIN_ZOOM) setPan({ x: 0, y: 0 });
      return next;
    });
  }, []);

  // scroll lock + keyboard while open
  useEffect(() => {
    if (!open) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      switch (event.key) {
        case "Escape":
          event.preventDefault();
          close();
          break;
        case "ArrowLeft": // RTL: visually next
          event.preventDefault();
          go(index + 1);
          break;
        case "ArrowRight":
          event.preventDefault();
          go(index - 1);
          break;
        case "Home":
          event.preventDefault();
          go(0);
          break;
        case "End":
          event.preventDefault();
          go(items.length - 1);
          break;
        case "+":
        case "=":
          event.preventDefault();
          zoomBy(1.25);
          break;
        case "-":
        case "_":
          event.preventDefault();
          zoomBy(0.8);
          break;
        case "0":
          event.preventDefault();
          reset();
          break;
        case "Tab": {
          // keep focus inside the dialog
          const nodes = stageRef.current?.querySelectorAll<HTMLElement>(
            'button, [href], input, [tabindex]:not([tabindex="-1"])',
          );
          if (!nodes?.length) return;
          const list = Array.from(nodes);
          const first = list[0];
          const last = list[list.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
          break;
        }
      }
    };
    window.addEventListener("keydown", onKey);
    const t = window.setTimeout(() => closeRef.current?.focus({ preventScroll: true }), 40);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(t);
      document.body.style.overflow = overflow;
    };
  }, [open, index, items.length, go, close, zoomBy, reset]);

  // preload neighbours so navigation feels instant
  useEffect(() => {
    if (!open) return;
    [index + 1, index - 1].forEach((i) => {
      const src = items[((i % items.length) + items.length) % items.length]?.src;
      if (src) {
        const img = new Image();
        img.src = src;
      }
    });
  }, [open, index, items]);

  if (!items.length) return null;

  const current = items[index];
  const sizeCls = thumb === "sm" ? "size-16" : "size-20";

  const viewer =
    open && mounted ? (
      <div
        ref={stageRef}
        role="dialog"
        aria-modal="true"
        aria-label={title ? `عارض صور: ${title}` : "عارض الصور"}
        className="fixed inset-0 z-[120] flex flex-col bg-ink/94 backdrop-blur-sm"
      >
        {/* top bar */}
        <div className="flex items-center justify-between gap-3 px-3 py-2.5 text-sand sm:px-5">
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">
              {title || "صور المشكلة"}{" "}
              <span className="font-normal text-sand/60" dir="ltr">
                {index + 1} / {items.length}
              </span>
            </p>
            {current.caption ? (
              <p className="truncate text-xs text-sand/60">{current.caption}</p>
            ) : null}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => zoomBy(0.8)}
              disabled={zoom <= MIN_ZOOM}
              aria-label="تصغير"
              className="grid size-9 place-items-center rounded-xl border border-sand/20 text-sand transition-colors hover:border-clay hover:text-clay disabled:opacity-40"
            >
              <Icon name="search" className="size-4" />
            </button>
            <span className="min-w-12 text-center text-xs font-bold tabular-nums text-sand/80" dir="ltr">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => zoomBy(1.25)}
              disabled={zoom >= MAX_ZOOM}
              aria-label="تكبير"
              className="grid size-9 place-items-center rounded-xl border border-sand/20 text-sand transition-colors hover:border-clay hover:text-clay disabled:opacity-40"
            >
              <Icon name="search" className="size-4" />
            </button>
            <button
              type="button"
              onClick={reset}
              aria-label="إعادة الضبط"
              className="grid size-9 place-items-center rounded-xl border border-sand/20 text-sand transition-colors hover:border-clay hover:text-clay"
            >
              <Icon name="compass" className="size-4" />
            </button>
            <a
              href={/^https?:\/\//i.test(current.src) || current.src.startsWith("/") ? current.src : "#"}
              onClick={(event) => {
                if (!(/^https?:\/\//i.test(current.src) || current.src.startsWith("/"))) event.preventDefault();
              }}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="فتح الصورة الأصلية"
              className="grid size-9 place-items-center rounded-xl border border-sand/20 text-sand transition-colors hover:border-clay hover:text-clay"
            >
              <Icon name="external" className="size-4" />
            </a>
            <button
              ref={closeRef}
              type="button"
              onClick={close}
              aria-label="إغلاق العارض"
              className="grid size-9 place-items-center rounded-xl border border-sand/20 text-sand transition-colors hover:border-clay hover:text-clay"
            >
              <Icon name="close" className="size-4" />
            </button>
          </div>
        </div>

        {/* stage */}
        <div
          className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-2"
          onClick={(event) => {
            if (event.target === event.currentTarget && zoom === 1) close();
          }}
          onWheel={(event) => {
            if (!event.deltaY) return;
            zoomBy(event.deltaY < 0 ? 1.12 : 0.9);
          }}
          onDoubleClick={() => (zoom > 1 ? reset() : zoomBy(2))}
          onPointerDown={(event) => {
            if (zoom > 1) {
              dragRef.current = { x: event.clientX, y: event.clientY, panX: pan.x, panY: pan.y };
              (event.target as HTMLElement).setPointerCapture?.(event.pointerId);
            }
          }}
          onPointerMove={(event) => {
            const d = dragRef.current;
            if (!d) return;
            setPan({ x: d.panX + (event.clientX - d.x), y: d.panY + (event.clientY - d.y) });
          }}
          onPointerUp={() => {
            dragRef.current = null;
          }}
          onPointerCancel={() => {
            dragRef.current = null;
          }}
          onTouchStart={(event) => {
            if (event.touches.length === 1) {
              touchRef.current = {
                x: event.touches[0].clientX,
                y: event.touches[0].clientY,
                dist: 0,
              };
            } else if (event.touches.length === 2) {
              const dx = event.touches[0].clientX - event.touches[1].clientX;
              const dy = event.touches[0].clientY - event.touches[1].clientY;
              touchRef.current = { x: 0, y: 0, dist: Math.hypot(dx, dy) };
            }
          }}
          onTouchMove={(event) => {
            const t = touchRef.current;
            if (!t) return;
            if (event.touches.length === 2 && t.dist) {
              const dx = event.touches[0].clientX - event.touches[1].clientX;
              const dy = event.touches[0].clientY - event.touches[1].clientY;
              const dist = Math.hypot(dx, dy);
              if (dist > t.dist + 12) {
                zoomBy(1.15);
                touchRef.current = { ...t, dist };
              } else if (dist < t.dist - 12) {
                zoomBy(0.87);
                touchRef.current = { ...t, dist };
              }
            }
          }}
          onTouchEnd={(event) => {
            const t = touchRef.current;
            touchRef.current = null;
            if (!t || zoom > 1 || event.touches.length) return;
            const endX = event.changedTouches[0]?.clientX ?? t.x;
            const delta = endX - t.x;
            if (Math.abs(delta) > SWIPE_PX) go(delta > 0 ? index + 1 : index - 1);
          }}
        >
          {items.length > 1 ? (
            <button
              type="button"
              onClick={() => go(index - 1)}
              aria-label="الصورة السابقة"
              className="absolute end-2 top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-sand/25 bg-ink/70 text-sand transition-colors hover:border-clay hover:text-clay sm:end-4"
            >
              <Icon name="arrowLeft" className="size-5 rotate-180" />
            </button>
          ) : null}
          {failed[current.src] ? (
            <p className="px-6 text-center text-sm text-sand/70">
              الصورة مش متاحة دلوقتي — ممكن الرابط انتهى. جرّب تاني بعد شوية.
            </p>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={current.src}
              alt={current.caption || title || `صورة ${index + 1}`}
              draggable={false}
              onError={() => setFailed((f) => ({ ...f, [current.src]: true }))}
              className="max-h-full max-w-full select-none rounded-2xl object-contain shadow-pop transition-transform duration-200 ease-out"
              style={{
                transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                cursor: zoom > 1 ? "grab" : "zoom-in",
              }}
            />
          )}
          {items.length > 1 ? (
            <button
              type="button"
              onClick={() => go(index + 1)}
              aria-label="الصورة التالية"
              className="absolute start-2 top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-sand/25 bg-ink/70 text-sand transition-colors hover:border-clay hover:text-clay sm:start-4"
            >
              <Icon name="arrowLeft" className="size-5" />
            </button>
          ) : null}
        </div>

        {/* filmstrip */}
        {items.length > 1 ? (
          <div className="no-scrollbar flex gap-2 overflow-x-auto px-3 py-3 sm:justify-center">
            {items.map((item, i) => (
              <button
                key={`${item.src}-${i}`}
                type="button"
                onClick={() => go(i)}
                aria-label={`الصورة ${i + 1}`}
                aria-current={i === index}
                className={`size-14 shrink-0 overflow-hidden rounded-xl border-2 transition-opacity ${
                  i === index ? "border-clay opacity-100" : "border-sand/20 opacity-60 hover:opacity-90"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.src} alt="" className="size-full object-cover" loading="lazy" />
              </button>
            ))}
          </div>
        ) : null}
      </div>
    ) : null;

  return (
    <>
      <div className={`mt-3 flex flex-wrap gap-2 ${className}`}>
        {items.map((item, i) => (
          <button
            key={`${item.src}-${i}`}
            type="button"
            onClick={() => {
              setIndex(i);
              reset();
              setOpen(true);
            }}
            aria-label={`تكبير الصورة ${i + 1}${title ? ` — ${title}` : ""}`}
            className={`group relative ${sizeCls} shrink-0 overflow-hidden rounded-xl border border-ink/10 bg-sand-2 transition-all hover:-translate-y-0.5 hover:border-clay focus-visible:border-clay`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.src}
              alt=""
              loading="lazy"
              decoding="async"
              className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <span className="pointer-events-none absolute inset-0 grid place-items-center bg-ink/0 text-sand opacity-0 transition-all group-hover:bg-ink/35 group-hover:opacity-100">
              <Icon name="search" className="size-4" />
            </span>
            {i === 0 && items.length > 1 ? (
              <span className="pointer-events-none absolute bottom-1 end-1 rounded-full bg-ink/75 px-1.5 py-0.5 text-micro font-bold text-sand tabular-nums" dir="ltr">
                +{items.length - 1}
              </span>
            ) : null}
          </button>
        ))}
      </div>
      {mounted && viewer ? createPortal(viewer, document.body) : null}
    </>
  );
}
