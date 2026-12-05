"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/icons";

export function LocateButton({
  label = "📍 تحديد موقعي",
  className = "btn btn-clay",
  radius = 10,
}: {
  label?: string;
  className?: string;
  radius?: number;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function locate() {
    if (!navigator.geolocation) {
      setError("المتصفح لا يدعم تحديد الموقع — استخدم البحث بالمحافظة.");
      return;
    }
    setBusy(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(4);
        const lng = pos.coords.longitude.toFixed(4);
        document.cookie = `hirfa_geo=${lat},${lng}; path=/; max-age=2592000; samesite=lax`;
        window.localStorage.setItem("hirfa_geo_choice", "granted");
        router.push(`/nearby?lat=${lat}&lng=${lng}&radius=${radius}`);
      },
      () => {
        setBusy(false);
        setError("تعذر تحديد موقعك — تقدر تبحث بالمحافظة والمنطقة عادي.");
      },
      { timeout: 8000, maximumAge: 600000 },
    );
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button type="button" onClick={locate} disabled={busy} className={className}>
        <Icon name="pin" className="size-4" />
        {busy ? "جاري التحديد..." : label}
      </button>
      {error ? <span className="text-[11px] text-clay">{error}</span> : null}
    </span>
  );
}
