"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon, IconBadge } from "@/components/icons";

const PULSE_EVENTS = [
  {
    icon: "hammer",
    title: "تم قبول عرض سعر في مدينة نصر",
    sub: "تجديد مطبخ خشب • 2,400 ج.م • منذ 3 دقائق",
    href: "/requests",
  },
  {
    icon: "snowflake",
    title: "حرفي موثّق متاح الآن في سموحة",
    sub: "صيانة وشحن تكييفات • تقييم 4.9 ★",
    href: "/craftsmen?craft=%D8%AA%D9%83%D9%8A%D9%8A%D9%81%20%D9%88%D8%B5%D9%8A%D8%A7%D9%86%D8%A9",
  },
  {
    icon: "drop",
    title: "وفّر عميل 450 ج.م في المهندسين",
    sub: "بعد مقارنة 3 عروض أسعار سباكة",
    href: "/compare",
  },
  {
    icon: "zap",
    title: "استجابة طوارئ خلال 14 دقيقة",
    sub: "إصلاح عطل كهرباء بالمعادي • ضمان شهرين",
    href: "/emergency",
  },
  {
    icon: "roller",
    title: "عرض سعر جديد في التجمع الخامس",
    sub: "دهان وتشطيب شقة 160م • شامل الخامات",
    href: "/estimate",
  },
];

export function LivePulse() {
  const [dismissed, setDismissed] = useState(true);
  const [visible, setVisible] = useState(false);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    try {
      if (sessionStorage.getItem("hirfa_pulse_closed") === "1") return;
    } catch {
      // ignore
    }
    setDismissed(false);

    const initialTimer = window.setTimeout(() => setVisible(true), 2600);
    const cycle = window.setInterval(() => {
      setVisible(false);
      window.setTimeout(() => {
        setIndex((i) => (i + 1) % PULSE_EVENTS.length);
        setVisible(true);
      }, 450);
    }, 9500);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(cycle);
    };
  }, []);

  if (dismissed) return null;
  const item = PULSE_EVENTS[index];

  return (
    <div
      className={`fixed bottom-5 left-5 z-40 hidden max-w-xs transition-all duration-500 sm:block ${
        visible
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-4 opacity-0"
      }`}
    >
      <div className="card relative flex items-center gap-3 border border-ink/15 bg-[#fffdf8]/95 p-3 pl-8 shadow-pop backdrop-blur-xl">
        <button
          type="button"
          onClick={() => {
            setDismissed(true);
            try {
              sessionStorage.setItem("hirfa_pulse_closed", "1");
            } catch {
              // ignore
            }
          }}
          aria-label="إخفاء الإشعارات الحية"
          className="absolute left-2 top-2 grid size-5 place-items-center rounded-full text-ink-3 transition-colors hover:bg-ink/10 hover:text-ink"
        >
          <Icon name="close" className="size-3" />
        </button>

        <div className="relative shrink-0">
          <IconBadge name={item.icon} size="md" tone="auto" />
          <span className="absolute -right-0.5 -top-0.5 flex size-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-olive opacity-75" />
            <span className="relative inline-flex size-2.5 rounded-full bg-olive" />
          </span>
        </div>

        <Link href={item.href} className="min-w-0 flex-1 group">
          <p className="truncate text-xs font-bold text-ink transition-colors group-hover:text-clay">
            {item.title}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-ink-3">{item.sub}</p>
        </Link>
      </div>
    </div>
  );
}
