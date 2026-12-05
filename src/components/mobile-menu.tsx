"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/icons";

export function MobileMenu({
  nav,
  loggedIn,
  isCustomer = false,
}: {
  nav: Array<{ href: string; label: string }>;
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
        className="grid size-10 place-items-center rounded-full border border-ink/15 bg-[#fffdf8]"
      >
        <Icon name={open ? "close" : "menu"} className="size-5" />
      </button>

      {open ? (
        <div className="absolute inset-x-0 top-[72px] z-50 border-b border-ink/10 bg-sand/98 px-5 py-5 shadow-soft backdrop-blur-xl">
          <nav className="flex flex-col gap-1">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-xl px-3 py-2.5 text-lg font-medium text-ink-2 transition-colors hover:bg-ink/5 hover:text-ink"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/track"
              onClick={() => setOpen(false)}
              className="rounded-xl px-3 py-2.5 text-lg font-medium text-ink-2 transition-colors hover:bg-ink/5 hover:text-ink"
            >
              متابعة طلب خدمة
            </Link>
            <Link
              href="/favorites"
              onClick={() => setOpen(false)}
              className="rounded-xl px-3 py-2.5 text-lg font-medium text-ink-2 transition-colors hover:bg-ink/5 hover:text-ink"
            >
              المفضلة
            </Link>
          </nav>
          <div className="mt-4 flex flex-col gap-2">
            {loggedIn ? (
              <Link
                href={isCustomer ? "/account" : "/dashboard"}
                onClick={() => setOpen(false)}
                className="btn btn-primary w-full"
              >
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
                <Link href="/join" onClick={() => setOpen(false)} className="btn btn-clay w-full">
                  انضم كحرفي
                </Link>
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
