"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";

const CHOICE_KEY = "hirfa_geo_choice";

export function LocationConsent() {
  const router = useRouter();
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (window.localStorage.getItem(CHOICE_KEY)) return;
    const t = setTimeout(() => setShow(true), 6000);
    return () => clearTimeout(t);
  }, []);

  function decide(choice: "granted" | "manual" | "dismissed") {
    window.localStorage.setItem(CHOICE_KEY, choice);
    setShow(false);
    if (choice === "manual") router.push("/craftsmen");
  }

  function locate() {
    if (!navigator.geolocation) {
      decide("manual");
      return;
    }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(4);
        const lng = pos.coords.longitude.toFixed(4);
        document.cookie = `hirfa_geo=${lat},${lng}; path=/; max-age=2592000; samesite=lax`;
        window.localStorage.setItem(CHOICE_KEY, "granted");
        setShow(false);
        router.push(`/nearby?lat=${lat}&lng=${lng}&radius=10`);
      },
      () => {
        setBusy(false);
        decide("manual");
      },
      { timeout: 8000, maximumAge: 600000 },
    );
  }

  if (!show) return null;

  return (
    <div
      role="dialog"
      aria-label="تحديد الموقع"
      className="fixed inset-x-3 bottom-3 z-[60] sm:inset-x-auto sm:bottom-5 sm:left-5 sm:w-[380px]"
    >
      <div className="relative rounded-2xl border border-ink/15 bg-[#fffdf8]/95 p-4 shadow-pop backdrop-blur">
        <button
          type="button"
          onClick={() => decide("dismissed")}
          aria-label="إغلاق"
          className="absolute left-2.5 top-2.5 grid size-8 place-items-center rounded-full text-ink-3 transition-colors hover:bg-ink/5 hover:text-ink"
        >
          <Icon name="close" className="size-4" />
        </button>
        <div className="flex items-center gap-3 pl-8">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-clay/12 text-clay">
            <Icon name="compass" className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="font-display text-base leading-tight">شوف الحرفيين الأقرب ليك</p>
            <p className="mt-0.5 text-[11px] leading-5 text-ink-3">اختياري — بنستخدم موقعك مرة واحدة لترتيب النتائج بالمسافة.</p>
          </div>
        </div>
        <div className="mt-3 flex gap-2">
          <button type="button" onClick={locate} disabled={busy} className="btn btn-clay flex-1 px-3 py-2 text-sm">
            <Icon name="pin" className="size-4" />
            {busy ? "جاري التحديد..." : "تحديد موقعي"}
          </button>
          <button type="button" onClick={() => decide("manual")} className="btn btn-outline flex-1 px-3 py-2 text-sm">
            البحث يدوياً
          </button>
        </div>
      </div>
    </div>
  );
}
