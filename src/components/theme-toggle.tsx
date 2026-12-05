"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";

export type ThemeMode = "light" | "dark";

export function getActiveTheme(): ThemeMode {
  if (typeof document === "undefined") return "light";
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

export function applyThemeAttribute(mode: ThemeMode) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.setAttribute("data-theme", mode);
  root.style.colorScheme = mode;
  try {
    localStorage.setItem("hirfa_theme", mode);
  } catch {
    // ignore storage errors
  }
  window.dispatchEvent(new CustomEvent("hirfa-theme-change", { detail: mode }));
}

function spawnSphereShockwave(x: number, y: number, next: ThemeMode) {
  if (typeof document === "undefined") return;
  const maxRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  );
  const orb = document.createElement("div");
  orb.className = "theme-sphere-orb";
  orb.setAttribute("data-target-theme", next);
  orb.style.left = `${x}px`;
  orb.style.top = `${y}px`;
  orb.style.setProperty("--orb-size", `${Math.ceil(maxRadius * 2.15)}px`);
  document.body.appendChild(orb);
  window.setTimeout(() => {
    orb.remove();
  }, 780);
}

/**
 * Toggles between Light and Dark mode using the circular sphere reveal effect
 * originating from (x, y).
 */
export function triggerSphereThemeToggle(origin?: { x: number; y: number }) {
  if (typeof window === "undefined") return;
  const current = getActiveTheme();
  const next: ThemeMode = current === "dark" ? "light" : "dark";

  const x = origin?.x ?? window.innerWidth / 2;
  const y = origin?.y ?? 36;
  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  );

  const root = document.documentElement;
  root.style.setProperty("--sphere-x", `${x}px`);
  root.style.setProperty("--sphere-y", `${y}px`);
  root.style.setProperty("--sphere-r", `${Math.ceil(endRadius)}px`);

  spawnSphereShockwave(x, y, next);

  const docWithVT = document as Document & {
    startViewTransition?: (cb: () => void) => { ready: Promise<void> };
  };

  const prefersReduced =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (typeof docWithVT.startViewTransition === "function" && !prefersReduced) {
    try {
      const transition = docWithVT.startViewTransition(() => {
        applyThemeAttribute(next);
      });
      transition.ready
        .then(() => {
          root.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${Math.ceil(endRadius)}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 680,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
              pseudoElement: "::view-transition-new(root)",
            },
          );
        })
        .catch(() => {
          // ignore if transition aborted
        });
      return;
    } catch {
      // fallback below
    }
  }

  applyThemeAttribute(next);
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  const [theme, setTheme] = useState<ThemeMode>("light");
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setTheme(getActiveTheme());
    const handler = (e: Event) => {
      const custom = e as CustomEvent<ThemeMode>;
      setTheme(custom.detail ?? getActiveTheme());
    };
    window.addEventListener("hirfa-theme-change", handler);
    return () => window.removeEventListener("hirfa-theme-change", handler);
  }, []);

  const isDark = theme === "dark";

  return (
    <button
      ref={btnRef}
      type="button"
      onClick={(e) => {
        const rect = btnRef.current?.getBoundingClientRect();
        const x =
          e.clientX || (rect ? rect.left + rect.width / 2 : window.innerWidth / 2);
        const y = e.clientY || (rect ? rect.top + rect.height / 2 : 36);
        triggerSphereThemeToggle({ x, y });
      }}
      aria-label={isDark ? "تفعيل الوضع النهاري" : "تفعيل الوضع الليلي"}
      title={isDark ? "الوضع النهاري" : "الوضع الليلي (تأثير الكرة)"}
      className={`group relative grid size-10 place-items-center overflow-hidden rounded-full border border-ink/15 bg-[#fffdf8] text-ink-2 shadow-2xs transition-all duration-300 hover:-translate-y-0.5 hover:border-clay hover:text-clay ${className}`}
    >
      <span
        className={`pointer-events-none absolute inset-0 rounded-full opacity-0 transition-opacity duration-300 group-hover:opacity-100 ${
          isDark
            ? "bg-radial from-gold/25 via-transparent to-transparent"
            : "bg-radial from-clay/20 via-transparent to-transparent"
        }`}
      />
      <span className="relative grid place-items-center transition-transform duration-500 group-hover:rotate-12 group-active:scale-90">
        {isDark ? (
          <Icon name="sun" className="size-4.5 text-gold" />
        ) : (
          <Icon name="moon" className="size-4.5" />
        )}
      </span>
    </button>
  );
}
