"use client";

import {
  Children,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Icon } from "@/components/icons";

export type SlideMeta = {
  title: string;
  icon?: string;
  /** on desktop this slide spans every grid column (full width) */
  span?: boolean;
};

/**
 * Mobile-first slide deck for dense dashboard sections (الأمان والسجل).
 *
 *  - On phones the panels become swipeable, scroll-snapped slides (RTL aware)
 *    with a chip picker + dots, so wide tables never overflow the viewport.
 *  - From `lg` up the very same DOM renders as a normal vertical stack — the
 *    desktop UI/UX is untouched and no content is duplicated.
 */
export function SectionSlider({
  slides,
  children,
  className = "",
  trackClassName = "",
}: {
  slides: SlideMeta[];
  children: ReactNode;
  className?: string;
  /** extra classes for the track — used to restore the desktop grid layout */
  trackClassName?: string;
}) {
  const panels = useMemo(() => Children.toArray(children), [children]);
  const trackRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!visible) return;
        const index = itemRefs.current.indexOf(visible.target as HTMLDivElement);
        if (index >= 0) setActive(index);
      },
      { root: track, threshold: [0.35, 0.6, 0.9] },
    );
    for (const node of itemRefs.current) if (node) observer.observe(node);
    return () => observer.disconnect();
  }, [panels.length]);

  const goTo = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(index, panels.length - 1));
      itemRefs.current[clamped]?.scrollIntoView({
        behavior: "smooth",
        inline: "start",
        block: "nearest",
      });
      setActive(clamped);
    },
    [panels.length],
  );

  const onKey = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "ArrowLeft") {
        // RTL: the visually next slide sits to the left.
        event.preventDefault();
        goTo(active + 1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        goTo(active - 1);
      } else if (event.key === "Home") {
        event.preventDefault();
        goTo(0);
      } else if (event.key === "End") {
        event.preventDefault();
        goTo(panels.length - 1);
      }
    },
    [active, goTo, panels.length],
  );

  if (panels.length <= 1) return <div className={className}>{children}</div>;

  return (
    <section className={className} aria-label={slides[0]?.title ?? "أقسام"}>
      {/* slide picker — phones only */}
      <div className="mb-3 lg:hidden">
        <div className="no-scrollbar -mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-1">
          {slides.map((slide, index) => (
            <button
              key={slide.title}
              type="button"
              onClick={() => goTo(index)}
              aria-current={index === active}
              className={`flex shrink-0 snap-start items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                index === active
                  ? "border-ink bg-ink text-sand"
                  : "border-ink/15 bg-sand text-ink-2"
              }`}
            >
              {slide.icon ? <Icon name={slide.icon} className="size-4" /> : null}
              {slide.title}
            </button>
          ))}
        </div>
        <div className="mt-2 flex items-center justify-between gap-3">
          <span className="text-[11px] text-ink-3">
            {active + 1} / {panels.length} — اسحب يمين أو شمال
          </span>
          <span className="flex items-center gap-1">
            {slides.map((slide, index) => (
              <button
                key={`dot-${slide.title}`}
                type="button"
                aria-label={slide.title}
                onClick={() => goTo(index)}
                className={`h-1.5 rounded-full transition-all ${
                  index === active ? "w-5 bg-clay" : "w-1.5 bg-ink/20"
                }`}
              />
            ))}
          </span>
        </div>
      </div>

      <div
        ref={trackRef}
        onKeyDown={onKey}
        tabIndex={0}
        role="group"
        aria-roledescription="شرائح"
        className={`no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 outline-none lg:block lg:overflow-visible lg:pb-0 ${trackClassName}`}
      >
        {panels.map((panel, index) => (
          <div
            key={index}
            ref={(node) => {
              itemRefs.current[index] = node;
            }}
            aria-roledescription="شريحة"
            aria-label={slides[index]?.title ?? `شريحة ${index + 1}`}
            className={`min-w-0 w-[88vw] max-w-[88vw] shrink-0 snap-start lg:w-auto lg:max-w-none ${
              slides[index]?.span ? "lg:col-span-full" : ""
            }`}
          >
            <div className="min-w-0">{panel}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
