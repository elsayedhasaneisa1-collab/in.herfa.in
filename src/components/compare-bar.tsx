"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";

export type CompareItem = { slug: string; name: string };
const STORAGE_KEY = "hirfa_compare";
const EVENT_NAME = "hirfa-compare-change";

function readCompare(): CompareItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 4) : [];
  } catch {
    return [];
  }
}

function writeCompare(items: CompareItem[]) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, 4)));
  window.dispatchEvent(new Event(EVENT_NAME));
}

export function CompareToggle({
  slug,
  name,
  className = "",
}: {
  slug: string;
  name: string;
  className?: string;
}) {
  const [selected, setSelected] = useState(false);

  useEffect(() => {
    const sync = () => setSelected(readCompare().some((i) => i.slug === slug));
    sync();
    window.addEventListener(EVENT_NAME, sync);
    return () => window.removeEventListener(EVENT_NAME, sync);
  }, [slug]);

  function toggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const list = readCompare();
    if (list.some((i) => i.slug === slug)) {
      writeCompare(list.filter((i) => i.slug !== slug));
    } else {
      if (list.length >= 4) {
        writeCompare([...list.slice(1), { slug, name }]);
      } else {
        writeCompare([...list, { slug, name }]);
      }
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={selected}
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-micro font-semibold transition-colors ${
        selected
          ? "border-ink bg-ink text-sand"
          : "border-ink/15 bg-[#fffdf8] text-ink-2 hover:border-clay hover:text-clay"
      } ${className}`}
    >
      <Icon name="scale" className="size-3.5" />
      {selected ? "في المقارنة" : "قارن"}
      {selected ? <Icon name="check" className="size-4" /> : null}
    </button>
  );
}

export function CompareFloatingBar() {
  const [items, setItems] = useState<CompareItem[]>([]);

  useEffect(() => {
    const sync = () => setItems(readCompare());
    sync();
    window.addEventListener(EVENT_NAME, sync);
    return () => window.removeEventListener(EVENT_NAME, sync);
  }, []);

  if (items.length === 0) return null;

  const query = items.map((i) => encodeURIComponent(i.slug)).join(",");

  return (
    <div className="fixed inset-x-0 bottom-4 z-40 px-4">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-ink bg-ink px-5 py-3 text-sand shadow-pop">
        <div className="flex flex-wrap items-center gap-2">
          <Icon name="scale" className="size-5 text-clay-2" />
          <span className="text-sm font-semibold">المقارنة ({items.length}/4):</span>
          {items.map((item) => (
            <button
              key={item.slug}
              type="button"
              onClick={() => writeCompare(items.filter((i) => i.slug !== item.slug))}
              className="inline-flex items-center gap-1 rounded-full bg-sand/15 px-2.5 py-1 text-xs hover:bg-sand/25"
            >
              {item.name}
              <Icon name="close" className="size-3" />
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => writeCompare([])}
            className="text-xs text-sand/65 hover:text-sand"
          >
            مسح
          </button>
          <Link href={`/compare?slugs=${query}`} className="btn btn-clay px-4 py-2 text-xs">
            قارن دلوقتي
            <Icon name="arrowLeft" className="size-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
