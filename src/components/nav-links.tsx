"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/", label: "الرئيسية" },
  { href: "/craftsmen", label: "الحرفيون" },
  { href: "/nearby", label: "بالقرب منك" },
  { href: "/requests", label: "سوق الخدمات" },
  { href: "/compare", label: "المقارنة" },
  { href: "/pricing", label: "الباقات" },
];

export function NavLinks() {
  const pathname = usePathname();
  return (
    <nav className="hidden items-center gap-6 lg:flex" aria-label="التنقل الرئيسي">
      {NAV.map((item) => {
        const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`link-underline relative text-[15px] transition-colors ${
              active ? "font-bold text-ink" : "font-medium text-ink-2 hover:text-ink"
            }`}
          >
            {item.label}
            {active ? (
              <span className="absolute -bottom-2 right-0 h-[3px] w-full rounded-full bg-clay" />
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
