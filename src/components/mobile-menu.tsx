"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import brand from "@/config/brand.json";
import { Icon, IconBadge } from "@/components/icons";
import { triggerSphereThemeToggle } from "@/components/theme-toggle";
import { InstallAppButton } from "@/components/pwa";

type NavItem = { href: string; label: string; icon?: string };

const EXIT_MS = 380;

export function MobileMenu({
  nav,
  loggedIn,
  isCustomer = false,
  side = "left",
}: {
  nav: NavItem[];
  loggedIn: boolean;
  isCustomer?: boolean;
  side?: "left" | "right";
}) {
  const fromLeft = side === "left";
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false); // in the DOM
  const [open, setOpen] = useState(false); // visually open (drives transitions)
  const portalReady = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const [lastPath, setLastPath] = useState(pathname);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const show = useCallback(() => {
    setMounted(true);
    requestAnimationFrame(() => requestAnimationFrame(() => setOpen(true)));
  }, []);

  const hide = useCallback(() => {
    setOpen(false);
    window.setTimeout(() => {
      setMounted(false);
      triggerRef.current?.focus({ preventScroll: true });
    }, EXIT_MS);
  }, []);

  // close on navigation (back/forward included) — adjust state during render
  if (pathname !== lastPath) {
    setLastPath(pathname);
    if (mounted) {
      setOpen(false);
      setMounted(false);
    }
  }

  // ESC, scroll lock, initial focus
  useEffect(() => {
    if (!mounted) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && hide();
    const { overflow, paddingRight } = document.body.style;
    const gap = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (gap > 0) document.body.style.paddingRight = `${gap}px`;
    window.addEventListener("keydown", onKey);
    const t = window.setTimeout(() => closeRef.current?.focus({ preventScroll: true }), 60);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(t);
      document.body.style.overflow = overflow;
      document.body.style.paddingRight = paddingRight;
    };
  }, [mounted, hide]);

  const isActive = (href: string) => {
    const path = href.split("?")[0].split("#")[0] || "/";
    return path === "/" ? pathname === "/" && !href.includes("?") : pathname.startsWith(path) && !href.includes("?");
  };

  const showJoin = !loggedIn || isCustomer;
  let i = 0; // stagger index
  const stagger = () => ({ style: { transitionDelay: open ? `${90 + i++ * 38}ms` : "0ms" } });

  const drawer = mounted ? (
    <div className="fixed inset-0 z-[100]" role="dialog" aria-modal="true" aria-label="القائمة الرئيسية">
      {/* backdrop */}
      <button
        type="button"
        aria-label="إغلاق القائمة"
        tabIndex={-1}
        onClick={hide}
        className={`absolute inset-0 bg-ink/45 backdrop-blur-[3px] transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
      />

      {/* panel — slides from the owner-selected side */}
      <aside
        className={`drawer-panel absolute inset-y-0 flex w-[88vw] max-w-[380px] flex-col overflow-hidden bg-sand shadow-[0_0_60px_-10px_rgba(23,20,15,0.45)] ${
          fromLeft ? "drawer-from-left left-0 rounded-r-[28px]" : "right-0 rounded-l-[28px]"
        } ${open ? "translate-x-0" : fromLeft ? "-translate-x-full" : "translate-x-full"}`}
      >
        <div className={`pointer-events-none absolute -top-24 size-64 rounded-full bg-clay/15 blur-3xl ${fromLeft ? "-right-20" : "-left-20"}`} />

        {/* head */}
        <div className="relative flex items-center justify-between px-5 pb-3 pt-[max(1.1rem,env(safe-area-inset-top))]">
          <Link href="/" onClick={hide} className="inline-flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={brand.appIcon} alt="" width={36} height={36} className="size-9 rounded-xl shadow-soft" />
            <span className="font-display text-2xl leading-none" style={{ fontFamily: '"Reem Kufi", serif' }}>
              حِرفتي
            </span>
          </Link>
          <button
            ref={closeRef}
            type="button"
            onClick={hide}
            aria-label="إغلاق"
            className="grid size-10 place-items-center rounded-full border border-ink/12 bg-[#fffdf8] text-ink-2 transition-all duration-300 hover:rotate-90 hover:border-clay hover:text-clay"
          >
            <Icon name="close" className="size-5" />
          </button>
        </div>

        <div className="relative flex-1 overflow-y-auto overscroll-contain px-5 pb-6">
          {/* JOIN — first and prominent */}
          {showJoin ? (
            <Link
              href="/join"
              onClick={hide}
              {...stagger()}
              className={`drawer-item group relative mt-1 flex items-center gap-3 overflow-hidden rounded-2xl bg-ink p-4 text-sand shadow-pop ${open ? "is-in" : ""}`}
            >
              <span className="pointer-events-none absolute -left-6 -top-10 size-32 rounded-full bg-clay/40 blur-2xl transition-transform duration-500 group-hover:scale-125" />
              <span className="relative grid size-12 shrink-0 place-items-center rounded-xl bg-clay text-white shadow-[0_10px_24px_-10px_rgba(200,85,61,0.9)]">
                <Icon name="briefcase" className="size-6" />
              </span>
              <span className="relative min-w-0 flex-1">
                <span className="block font-display text-lg leading-tight">انضم كحرفي</span>
                <span className="mt-0.5 block text-xs text-sand/70">اعرض شغلك لعملاء منطقتك — التسجيل مجاني</span>
              </span>
              <span className="relative grid size-8 place-items-center rounded-full bg-sand/10 transition-transform duration-300 group-hover:-translate-x-1">
                <Icon name="arrowLeft" className="size-4" />
              </span>
            </Link>
          ) : (
            <Link
              href={isCustomer ? "/account" : "/dashboard"}
              onClick={hide}
              {...stagger()}
              className={`drawer-item btn btn-primary mt-1 w-full ${open ? "is-in" : ""}`}
            >
              <Icon name={isCustomer ? "idcard" : "briefcase"} className="size-4" />
              {isCustomer ? "حسابي" : "لوحة التحكم"}
            </Link>
          )}

          {/* quick search */}
          <form action="/craftsmen" method="get" role="search" {...stagger()} className={`drawer-item mt-4 ${open ? "is-in" : ""}`}>
            <label htmlFor="drawer-q" className="sr-only">
              ابحث عن حرفي
            </label>
            <div className="flex items-center gap-2 rounded-2xl border border-ink/12 bg-[#fffdf8] px-3 py-1.5 focus-within:border-clay">
              <Icon name="search" className="size-4.5 shrink-0 text-ink-3" />
              <input
                id="drawer-q"
                name="q"
                size={1}
                placeholder="نجار، سباك، تسريب مياه…"
                className="w-full min-w-0 flex-1 bg-transparent py-1.5 text-sm outline-none placeholder:text-ink-3"
              />
            </div>
          </form>

          {/* nav */}
          <p {...stagger()} className={`drawer-item mb-1.5 mt-5 px-1 text-micro font-bold text-ink-3 ${open ? "is-in" : ""}`}>
            تصفّح
          </p>
          <nav className="grid gap-1">
            {nav.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={hide}
                  aria-current={active ? "page" : undefined}
                  {...stagger()}
                  className={`drawer-item group flex items-center gap-3 rounded-xl px-2.5 py-2.5 text-[15px] font-semibold transition-colors ${
                    active ? "bg-clay/10 text-clay" : "text-ink-2 hover:bg-ink/5 hover:text-ink"
                  } ${open ? "is-in" : ""}`}
                >
                  <IconBadge name={item.icon ?? "sparkles"} size="sm" tone={active ? "clay" : "auto"} />
                  <span className="flex-1">{item.label}</span>
                  <Icon
                    name="arrowLeft"
                    className={`size-4 transition-all duration-300 ${active ? "opacity-100" : "opacity-0 group-hover:-translate-x-0.5 group-hover:opacity-60"}`}
                  />
                </Link>
              );
            })}
          </nav>

          {/* quick actions */}
          <p {...stagger()} className={`drawer-item mb-2 mt-5 px-1 text-micro font-bold text-ink-3 ${open ? "is-in" : ""}`}>
            اختصارات
          </p>
          <div className="grid grid-cols-2 gap-2">
            {[
              { href: "/emergency", label: "طوارئ 24 ساعة", icon: "zap", tone: "clay" as const },
              { href: "/track", label: "متابعة طلب", icon: "search", tone: "teal" as const },
              { href: "/favorites", label: "المحفوظون", icon: "heart", tone: "gold" as const },
            ].map((a) => (
              <Link
                key={a.href}
                href={a.href}
                onClick={hide}
                {...stagger()}
                className={`drawer-item flex flex-col items-start gap-2 rounded-2xl border border-ink/10 bg-[#fffdf8] p-3 text-sm font-semibold text-ink-2 transition-all hover:-translate-y-0.5 hover:border-clay/40 ${open ? "is-in" : ""}`}
              >
                <IconBadge name={a.icon} size="sm" tone={a.tone} />
                {a.label}
              </Link>
            ))}
            <button
              type="button"
              onClick={(e) => {
                triggerSphereThemeToggle({ x: e.clientX || window.innerWidth / 2, y: e.clientY || 120 });
                hide();
              }}
              {...stagger()}
              className={`drawer-item flex flex-col items-start gap-2 rounded-2xl border border-ink/10 bg-[#fffdf8] p-3 text-right text-sm font-semibold text-ink-2 transition-all hover:-translate-y-0.5 hover:border-clay/40 ${open ? "is-in" : ""}`}
            >
              <IconBadge name="moon" size="sm" tone="gold" />
              الوضع الليلي
            </button>
          </div>
          <InstallAppButton className="mt-3 w-full justify-center" />
        </div>

        {/* footer */}
        {!loggedIn ? (
          <div className="relative grid grid-cols-2 gap-2 border-t border-ink/10 bg-sand-2/60 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
            <Link href="/login" onClick={hide} className="btn btn-outline w-full px-3 py-2.5 text-sm">
              تسجيل الدخول
            </Link>
            <Link href="/register" onClick={hide} className="btn btn-ghost w-full px-3 py-2.5 text-sm">
              حساب عميل
            </Link>
          </div>
        ) : null}
      </aside>
    </div>
  ) : null;

  return (
    <div>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => (mounted ? hide() : show())}
        aria-label={open ? "إغلاق القائمة" : "فتح القائمة"}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="hamburger group flex h-9 min-w-9 items-center justify-center gap-2 rounded-full sm:h-10 sm:min-w-10 border border-ink/15 bg-[#fffdf8] transition-colors hover:border-clay lg:px-3.5"
        data-open={open ? "true" : "false"}
      >
        <span className="relative block h-3.5 w-[18px]">
          <span className="hamburger-line top-0" />
          <span className="hamburger-line top-1/2 -translate-y-1/2" />
          <span className="hamburger-line bottom-0" />
        </span>
        <span className="hidden text-xs font-semibold text-ink-2 lg:inline">القائمة</span>
      </button>
      {portalReady && drawer ? createPortal(drawer, document.body) : null}
    </div>
  );
}
