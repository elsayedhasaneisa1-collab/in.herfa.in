"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export const MAIN_NAV = [
  { href: "/", label: "الرئيسية", icon: "home" },
  { href: "/craftsmen", label: "دليل الحرفيين", icon: "tools" },
  { href: "/requests", label: "سوق الطلبات", icon: "briefcase" },
  { href: "/#how-it-works", label: "إزاي بتشتغل؟", icon: "compass" },
];
export function NavLinks() {
  const path = usePathname();
  return (
    <nav className="main-nav" aria-label="التنقل الرئيسي">
      {MAIN_NAV.map((item) => {
        const active =
          item.href === "/" ? path === "/" : path.startsWith(item.href);
        return (
          <Link
            key={item.href}
            className={active ? "active" : ""}
            aria-current={active ? "page" : undefined}
            href={item.href}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
