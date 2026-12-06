"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon, IconBadge } from "@/components/icons";
import { triggerSphereThemeToggle } from "@/components/theme-toggle";

export function MobileMenu({
  nav,
  loggedIn,
  isCustomer = false,
}: {
  nav: Array<{ href: string; label: string; icon?: string }>;
  loggedIn: boolean;
  isCustomer?: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="القائمة"
        aria-expanded={open}
        className="grid size-10 place-items-center rounded-full border border-ink/15 bg-[#fffdf8] transition-colors hover:border-clay hover:text-clay"
      >
        <Icon name={open ? "close" : "menu"} className="size-5" />
      </button>

      {open ? (
        <div className="absolute inset-x-0 top-[74px] z-50 border-b border-ink/10 bg-sand/98 px-5 py-5 shadow-pop backdrop-blur-xl">
          <nav className="grid gap-1.5 sm:grid-cols-2">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-base font-semibold text-ink-2 transition-colors hover:bg-ink/5 hover:text-ink"
              >
                <IconBadge name={item.icon ?? "sparkles"} size="sm" tone="clay" />
                {item.label}
              </Link>
            ))}
            <Link
              href="/emergency"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-base font-semibold text-clay transition-colors hover:bg-clay/10"
            >
              <IconBadge name="zap" size="sm" tone="clay" />
              حرفي طوارئ 24 ساعة
            </Link>
            <Link
              href="/track"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-base font-semibold text-ink-2 transition-colors hover:bg-ink/5 hover:text-ink"
            >
              <IconBadge name="search" size="sm" tone="teal" />
              متابعة طلب خدمة
            </Link>
            <Link
              href="/favorites"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-base font-semibold text-ink-2 transition-colors hover:bg-ink/5 hover:text-ink"
            >
              <IconBadge name="heart" size="sm" tone="gold" />
              الحرفيون المحفوظون
            </Link>
            <button
              type="button"
              onClick={(e) => {
                triggerSphereThemeToggle({
                  x: e.clientX || window.innerWidth / 2,
                  y: e.clientY || 120,
                });
                setOpen(false);
              }}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-right text-base font-semibold text-ink-2 transition-colors hover:bg-ink/5 hover:text-ink"
            >
              <IconBadge name="moon" size="sm" tone="gold" />
              تبديل الوضع الليلي / النهاري
            </button>
          </nav>
          <div className="mt-4 flex flex-col gap-2 border-t border-ink/10 pt-4 sm:flex-row">
            {loggedIn ? (
              <Link
                href={isCustomer ? "/account" : "/dashboard"}
                onClick={() => setOpen(false)}
                className="btn btn-primary w-full"
              >
                <Icon name={isCustomer ? "idcard" : "briefcase"} className="size-4" />
                {isCustomer ? "حسابي" : "لوحة التحكم"}
              </Link>
            ) : (
              <>
                <Link href="/login" onClick={() => setOpen(false)} className="btn btn-outline w-full">
                  تسجيل الدخول
                </Link>
                <Link href="/register" onClick={() => setOpen(false)} className="btn btn-ghost w-full">
                  حساب عميل جديد
                </Link>
                <Link href="/craftsmen" onClick={() => setOpen(false)} className="btn btn-clay w-full">
                  <Icon name="search" className="size-4" />
                  تصفّح الحرفيين
                </Link>
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
