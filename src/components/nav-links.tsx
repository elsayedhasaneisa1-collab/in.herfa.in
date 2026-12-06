"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/", label: "الرئيسية" },
  { href: "/craftsmen", label: "الحرفيون" },
  { href: "/nearby", label: "بالقرب منك" },
  { href: "/requests", label: "سوق الخدمات" },
  { href: "/lab", label: "ابتكارات حِرفتي ✨", highlight: true },
  { href: "/compare", label: "المقارنة" },
  { href: "/pricing", label: "الباقات" },
];

export function NavLinks() {
  const pathname = usePathname();
  return (
    <nav className="hidden items-center gap-4 xl:flex 2xl:gap-5" aria-label="التنقل الرئيسي">
      {NAV.map((item) => {
        const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`link-underline relative text-[14.5px] transition-colors ${
              item.highlight
                ? "rounded-full border border-clay/30 bg-clay/10 px-3 py-1 font-bold text-clay hover:bg-clay hover:text-white"
                : active
                  ? "font-bold text-ink"
                  : "font-medium text-ink-2 hover:text-ink"
            }`}
          >
            {item.label}
            {active && !item.highlight ? (
              <span className="absolute -bottom-2 right-0 h-[3px] w-full rounded-full bg-clay" />
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
