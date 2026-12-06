"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";

/** Live connection status + retry; returns the visitor automatically when back online. */
export function ConnectionRetry() {
  const [online, setOnline] = useState(true);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    const back = () => {
      setOnline(true);
      setTimeout(() => window.location.reload(), 600);
    };
    window.addEventListener("online", back);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", back);
      window.removeEventListener("offline", update);
    };
  }, []);

  function retry() {
    setChecking(true);
    setTimeout(() => window.location.reload(), 300);
  }

  return (
    <>
      <button type="button" onClick={retry} disabled={checking} className="btn btn-primary">
        <Icon name="refresh" className={`size-4 ${checking ? "animate-spin" : ""}`} />
        {checking ? "بنحاول…" : "إعادة المحاولة"}
      </button>
      <span
        role="status"
        className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-bold ${online ? "bg-teal/10 text-teal" : "bg-clay/10 text-clay"}`}
      >
        <span className={`size-2 rounded-full ${online ? "bg-teal" : "animate-pulse bg-clay"}`} />
        {online ? "الاتصال رجع — جاري التحميل" : "في انتظار الاتصال…"}
      </span>
    </>
  );
}
