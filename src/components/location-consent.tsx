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
    const t = setTimeout(() => setShow(true), 1200);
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
    <div className="fixed inset-x-0 bottom-4 z-[60] px-4">
      <div className="mx-auto max-w-md rounded-3xl border-2 border-ink bg-[#fffdf8] p-5 shadow-pop">
        <div className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-clay/12 text-clay">
            <Icon name="compass" className="size-6" />
          </span>
          <div>
            <p className="font-display text-lg leading-tight">اعثر على الحرفيين الأقرب إليك</p>
            <p className="mt-1 text-xs leading-6 text-ink-3">
              اختياري تماماً: نحدد موقعك مرة واحدة لترتيب النتائج بالمسافة، ولا نتتبعك في الخلفية.
            </p>
          </div>
        </div>
        <div className="mt-4 flex gap-2">
          <button type="button" onClick={locate} disabled={busy} className="btn btn-clay flex-1 px-3 py-2 text-sm">
            <Icon name="pin" className="size-4" />
            {busy ? "جاري التحديد..." : "تحديد موقعي"}
          </button>
          <button type="button" onClick={() => decide("manual")} className="btn btn-outline flex-1 px-3 py-2 text-sm">
            البحث يدوياً
          </button>
        </div>
        <button
          type="button"
          onClick={() => decide("dismissed")}
          className="mt-2 w-full text-center text-[11px] text-ink-3 hover:text-ink"
        >
          ليس الآن
        </button>
      </div>
    </div>
  );
}
