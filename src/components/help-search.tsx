"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import type { HelpCategory } from "@/lib/help";

export function HelpSearch({ categories }: { categories: HelpCategory[] }) {
  const [q, setQ] = useState("");
  const [active, setActive] = useState<string>("all");

  const filtered = useMemo(() => {
    const term = q.trim();
    return categories
      .filter((c) => active === "all" || c.key === active)
      .map((c) => ({
        ...c,
        items: term
          ? c.items.filter((i) => i.q.includes(term) || i.a.includes(term))
          : c.items,
      }))
      .filter((c) => c.items.length);
  }, [categories, q, active]);

  return (
    <div>
      <div className="relative">
        <Icon name="search" className="pointer-events-none absolute right-4 top-1/2 size-5 -translate-y-1/2 text-ink-3" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="input pr-12"
          placeholder="دوّر على سؤالك… مثال: أخفي عنواني، أحجز موعد، طلب عاجل"
        />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActive("all")}
          className={`chip ${active === "all" ? "border-ink bg-ink text-sand" : ""}`}
        >
          الكل
        </button>
        {categories.map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={() => setActive(c.key)}
            className={`chip ${active === c.key ? "border-clay bg-clay text-white" : ""}`}
          >
            <Icon name={c.icon} className="size-3.5" />
            {c.title}
          </button>
        ))}
      </div>

      <div className="mt-8 space-y-8">
        {filtered.map((c) => (
          <section key={c.key}>
            <h2 className="flex items-center gap-2 text-2xl">
              <Icon name={c.icon} className="size-6 text-clay" />
              {c.title}
            </h2>
            <div className="mt-4 space-y-3">
              {c.items.map((item) => (
                <details key={item.q} className="card group p-5">
                  <summary className="flex cursor-pointer items-center justify-between gap-4 font-semibold">
                    {item.q}
                    <Icon name="plus" className="size-5 shrink-0 text-clay transition-transform duration-300 group-open:rotate-45" />
                  </summary>
                  <p className="mt-3 leading-8 text-ink-2">{item.a}</p>
                </details>
              ))}
            </div>
          </section>
        ))}
        {!filtered.length ? (
          <p className="card p-8 text-center text-ink-3">
            ملقيناش نتيجة للبحث ده — جرّب كلمة تانية أو تواصل مع الدعم.
          </p>
        ) : null}
      </div>
    </div>
  );
}
