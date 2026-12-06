"use client";

import { useState } from "react";
import { toggleHolidayAction } from "@/app/actions/features";
import { Icon } from "@/components/icons";

export type Booking = { id: number; date: string; time: string; title: string; code: string; customer: string };

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function CalendarGrid({
  bookings,
  holidays,
}: {
  bookings: Booking[];
  holidays: string[];
}) {
  const now = new Date();
  const [cursor, setCursor] = useState({ y: now.getFullYear(), m: now.getMonth() });

  const first = new Date(cursor.y, cursor.m, 1);
  const startWeekday = (first.getDay() + 1) % 7; // Saturday-first grid
  const daysInMonth = new Date(cursor.y, cursor.m + 1, 0).getDate();
  const cells: Array<{ date: string; day: number } | null> = [
    ...Array.from({ length: startWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => ({
      date: `${cursor.y}-${pad(cursor.m + 1)}-${pad(i + 1)}`,
      day: i + 1,
    })),
  ];

  const byDate = new Map<string, Booking[]>();
  for (const b of bookings) {
    if (!b.date) continue;
    byDate.set(b.date, [...(byDate.get(b.date) ?? []), b]);
  }

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setCursor((c) => (c.m === 0 ? { y: c.y - 1, m: 11 } : { y: c.y, m: c.m - 1 }))}
          className="btn btn-ghost px-3 py-1.5 text-xs"
        >
          <Icon name="arrowRight" className="size-4" />
        </button>
        <p className="font-display text-lg">
          {new Date(cursor.y, cursor.m, 1).toLocaleDateString("ar-EG-u-nu-latn", { month: "long", year: "numeric" })}
        </p>
        <button
          type="button"
          onClick={() => setCursor((c) => (c.m === 11 ? { y: c.y + 1, m: 0 } : { y: c.y, m: c.m + 1 }))}
          className="btn btn-ghost px-3 py-1.5 text-xs"
        >
          <Icon name="arrowLeft" className="size-4" />
        </button>
      </div>

      <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-ink-3">
        {["سبت", "حد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة"].map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((cell, i) =>
          cell === null ? (
            <span key={`e${i}`} />
          ) : (
            <form key={cell.date} action={toggleHolidayAction}>
              <input type="hidden" name="date" value={cell.date} />
              <button
                type="submit"
                title={holidays.includes(cell.date) ? "إلغاء الإجازة" : "علّم كإجازة"}
                className={`flex min-h-16 w-full flex-col items-center gap-0.5 rounded-xl border p-1 text-xs transition-colors ${
                  holidays.includes(cell.date)
                    ? "border-clay/50 bg-clay/10 text-clay"
                    : byDate.has(cell.date)
                      ? "border-olive/50 bg-olive/10"
                      : "border-ink/10 bg-[#fffdf8] hover:border-ink/30"
                }`}
              >
                <span className="font-bold">{cell.day}</span>
                {holidays.includes(cell.date) ? <span className="text-[9px]">إجازة</span> : null}
                {(byDate.get(cell.date) ?? []).slice(0, 2).map((b) => (
                  <span key={b.id} className="w-full truncate rounded bg-olive/20 px-1 text-[9px] text-ink">
                    {b.time} {b.customer.split(" ")[0]}
                  </span>
                ))}
              </button>
            </form>
          ),
        )}
      </div>
      <p className="mt-3 text-[11px] text-ink-3">
        اضغط على أي يوم لتعليمه إجازة (أو إلغاءها). المواعيد المحجوزة من العملاء تظهر بالأخضر.
      </p>
    </div>
  );
}
