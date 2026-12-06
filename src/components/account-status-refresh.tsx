"use client";
import { useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
export function AccountStatusRefresh() {
  const router = useRouter();
  const [pending, start] = useTransition();
  useEffect(() => {
    const refresh = () => {
      if (!document.hidden) router.refresh();
    };
    const id = setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", refresh);
    };
  }, [router]);
  return (
    <button
      type="button"
      disabled={pending}
      className="btn btn-outline text-sm"
      onClick={() => start(() => router.refresh())}
    >
      <RefreshCw size={15} />
      {pending ? "جاري التحديث…" : "تحديث حالة الحساب"}
    </button>
  );
}
