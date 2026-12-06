"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/icons";

export function NearestButton() {
  const router = useRouter();
  const params = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const active = params.get("sort") === "nearest" && Boolean(params.get("lat"));

  function locate() {
    if (!navigator.geolocation) {
      setError("المتصفح لا يدعم تحديد الموقع، اختار المحافظة من الفلاتر.");
      return;
    }
    setBusy(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = new URLSearchParams(params.toString());
        next.set("lat", pos.coords.latitude.toFixed(4));
        next.set("lng", pos.coords.longitude.toFixed(4));
        next.set("sort", "nearest");
        router.push(`/craftsmen?${next.toString()}`);
        setBusy(false);
      },
      () => {
        setError("تعذر تحديد موقعك، اختار المحافظة والمنطقة وهنرتبلك الأقرب.");
        setBusy(false);
      },
      { timeout: 8000 },
    );
  }

  return (
    <div className="inline-flex flex-col items-start">
      <button
        type="button"
        onClick={locate}
        disabled={busy}
        className={`btn px-4 py-2 text-xs ${active ? "btn-clay" : "btn-outline"}`}
      >
        <Icon name="compass" className="size-4" />
        {busy ? "جاري تحديد موقعك…" : active ? "مرتب بالأقرب لموقعك" : "أقرب الحرفيين ليا"}
        {active && !busy ? <Icon name="check" className="size-4" /> : null}
      </button>
      {error ? <span className="mt-1 text-micro text-clay">{error}</span> : null}
    </div>
  );
}
