"use client";

import { useCallback, useEffect, useState } from "react";
import { Icon } from "@/components/icons";

type PushState = "unsupported" | "loading" | "off" | "on" | "denied" | "ios-install";

const MARK = "hirfa-push-sync";
const RESYNC_MS = 24 * 60 * 60 * 1000;
let syncing: Promise<void> | null = null;

function b64ToBytes(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function supported() {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

function isIosBrowserTab() {
  const ua = navigator.userAgent;
  const ios = /iphone|ipad|ipod/i.test(ua) || (ua.includes("Mac") && "ontouchend" in document);
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return ios && !standalone;
}

/** Resolves after `ms` — used so no browser state can pin the switch in "loading". */
function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_resolve, reject) => window.setTimeout(() => reject(new Error(message)), ms)),
  ]);
}

/**
 * pushManager.subscribe() needs an ACTIVE worker: a registration that is still installing or
 * waiting throws "no active Service Worker" (the original toggle failure). Wait for `ready`;
 * only if that stalls, fall back to a registration that already has an active worker.
 */
async function registration() {
  const existing =
    (await navigator.serviceWorker.getRegistration("/")) ??
    (await withTimeout(
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }),
      8_000,
      "sw-timeout",
    ));
  if (existing.active) return existing;
  try {
    return await withTimeout(navigator.serviceWorker.ready, 15_000, "sw-timeout");
  } catch (error) {
    if (existing.active) return existing;
    throw error;
  }
}

async function send(method: "POST" | "DELETE", sub: PushSubscription) {
  const res = await fetch("/api/push/subscribe", {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(method === "POST" ? sub.toJSON() : { endpoint: sub.endpoint }),
    cache: "no-store",
  });
  return res.ok;
}

/** Shared push state. `syncKey` changes per login session → the device is re-bound once per session. */
export function usePush(syncKey = "") {
  const [state, setState] = useState<PushState>("loading");
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!supported()) {
        if (alive) setState(typeof window !== "undefined" && isIosBrowserTab() ? "ios-install" : "unsupported");
        return;
      }
      if (Notification.permission === "denied") {
        if (alive) setState("denied");
        return;
      }
      try {
        const reg = await navigator.serviceWorker.getRegistration("/");
        const sub = await reg?.pushManager.getSubscription();
        if (!alive) return;
        if (sub && Notification.permission === "granted") {
          setState("on");
          // Lightweight re-sync: at most once per session key / 24h (saves DB writes).
          let mark: { k?: string; at?: number } = {};
          try {
            mark = JSON.parse(localStorage.getItem(MARK) || "{}");
          } catch {
            /* ignore */
          }
          if ((mark.k !== syncKey || !mark.at || Date.now() - mark.at > RESYNC_MS) && !syncing) {
            // module-level guard: several mounted toggles never double-post
            syncing = send("POST", sub)
              .then((ok) => {
                if (ok) localStorage.setItem(MARK, JSON.stringify({ k: syncKey, at: Date.now() }));
              })
              .catch(() => undefined)
              .finally(() => {
                syncing = null;
              });
          }
        } else setState("off");
      } catch {
        if (alive) setState("off");
      }
    })();
    return () => {
      alive = false;
    };
  }, [syncKey]);

  const enable = useCallback(async () => {
    setError("");
    if (!supported()) {
      setState(typeof window !== "undefined" && isIosBrowserTab() ? "ios-install" : "unsupported");
      return;
    }
    setState("loading");
    try {
      const permission = await Notification.requestPermission();
      if (permission === "denied") {
        setState("denied");
        setError("الإشعارات محظورة من المتصفح — افتح أيقونة القفل بجوار الرابط واسمح بالإشعارات، ثم ارجع هنا.");
        return;
      }
      if (permission !== "granted") {
        setState("off");
        setError("ماخدناش إذن الإشعارات. اضغط الزر تاني واختار «سماح / Allow» من نافذة المتصفح.");
        return;
      }

      const keyRes = await fetch("/api/push/key", { cache: "no-store" });
      if (keyRes.status === 401) {
        setState("off");
        setError("جلستك انتهت — سجّل دخولك تاني وبعدها فعّل الإشعارات.");
        return;
      }
      const key = (await keyRes.json().catch(() => ({}))) as { enabled?: boolean; publicKey?: string };
      if (!keyRes.ok || !key.enabled || !key.publicKey) {
        setState("off");
        setError("خدمة الإشعارات مش متاحة دلوقتي (مفاتيح VAPID مش جاهزة) — بلّغ الإدارة أو جرّب بعد شوية.");
        return;
      }

      let reg: ServiceWorkerRegistration;
      try {
        reg = await registration();
      } catch {
        setState("off");
        setError("المتصفح لسه بيجهّز عامل الإشعارات (Service Worker). اعمل تحديث للصفحة — وتأكد إنك مش في نافذة تصفح خفي — وجرّب تاني.");
        return;
      }
      if (!reg?.pushManager) {
        setState("off");
        setError("المتصفح مش بيدعم الاشتراك في الإشعارات من الصفحة دي.");
        return;
      }

      let sub = await reg.pushManager.getSubscription();
      if (sub) await sub.unsubscribe().catch(() => undefined); // key may have rotated
      try {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: b64ToBytes(key.publicKey),
        });
      } catch (error) {
        setState("off");
        const name = (error as DOMException)?.name ?? "";
        setError(
          name === "NotAllowedError"
            ? "المتصفح رفض الاشتراك — اسمح بالإشعارات من إعدادات الموقع وجرّب تاني."
            : name === "InvalidStateError"
              ? "في اشتراك قديم واقف في المتصفح — اعمل تحديث للصفحة أو امسح بيانات الموقع وجرّب تاني."
              : "الاشتراك في الإشعارات فشل في المتصفح — جرّب تاني.",
        );
        return;
      }

      const saved = await send("POST", sub);
      if (!saved) {
        await sub.unsubscribe().catch(() => undefined);
        setState("off");
        setError("تعذّر حفظ الجهاز على الخادم (ممكن تكون وصلت للحد المسموح) — جرّب تاني بعد دقيقة.");
        return;
      }
      try {
        localStorage.setItem(MARK, JSON.stringify({ k: syncKey, at: Date.now() }));
      } catch {
        /* private mode: the subscription is saved server-side anyway */
      }
      setState("on");
      setError("");
      window.dispatchEvent(new Event("hirfati-push-changed"));
    } catch {
      setError("حصل خطأ غير متوقع أثناء التفعيل — اعمل تحديث للصفحة وجرّب تاني.");
      setState("off");
    }
  }, [syncKey]);

  const disable = useCallback(async () => {
    setError("");
    setState("loading");
    try {
      const reg = await navigator.serviceWorker.getRegistration("/");
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await send("DELETE", sub).catch(() => false);
        await sub.unsubscribe().catch(() => undefined);
      }
      try {
        localStorage.removeItem(MARK);
      } catch {
        /* ignore */
      }
      setState("off");
      setError("");
      window.dispatchEvent(new Event("hirfati-push-changed"));
    } catch {
      setState("on");
      setError("تعذّر الإيقاف — جرّب تاني، أو امسح اشتراك الموقع من إعدادات المتصفح.");
    }
  }, []);

  return { state, error, enable, disable };
}

const HINT: Record<PushState, string> = {
  unsupported: "متصفحك لا يدعم إشعارات الهاتف.",
  loading: "",
  off: "فعّلها عشان توصلك الطلبات والعروض فوراً حتى والموقع مقفول.",
  on: "مفعّلة على الجهاز ده.",
  denied: "الإشعارات محظورة من إعدادات المتصفح — اسمح بها من أيقونة القفل بجوار الرابط.",
  "ios-install": "على آيفون: أضف الموقع للشاشة الرئيسية (مشاركة ← إضافة إلى الشاشة الرئيسية) ثم فعّل الإشعارات.",
};

/** Self-contained toggle (e.g. on the notifications page). */
export function PushToggle({ syncKey = "", variant = "card" }: { syncKey?: string; variant?: "row" | "card" }) {
  const push = usePush(syncKey);
  return <PushToggleView push={push} variant={variant} />;
}

/** Compact row (inside the bell menu) or full card. */
export function PushToggleView({
  variant = "row",
  push,
}: {
  variant?: "row" | "card";
  push: ReturnType<typeof usePush>;
}) {
  const { state, error, enable, disable } = push;
  const actionable = state === "off" || state === "on" || state === "loading";

  return (
    <div
      className={
        variant === "card"
          ? "card flex flex-wrap items-center justify-between gap-3 p-4"
          : "flex flex-wrap items-center justify-between gap-2 border-b border-ink/10 px-4 py-2.5"
      }
    >
      <div className="flex min-w-0 flex-1 items-start gap-2">
        <span
          className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg ${
            state === "on" ? "bg-olive/15 text-olive" : "bg-clay/10 text-clay"
          }`}
        >
          <Icon name="bell" className="size-4" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-bold">إشعارات الهاتف (Push)</p>
          <p className="text-micro leading-5 text-ink-3 [overflow-wrap:anywhere]">{error || HINT[state]}</p>
        </div>
      </div>
      {actionable ? (
        <button
          type="button"
          role="switch"
          aria-checked={state === "on"}
          aria-label={state === "on" ? "إيقاف إشعارات الهاتف" : "تفعيل إشعارات الهاتف"}
          disabled={state === "loading"}
          onClick={() => (state === "on" ? disable() : enable())}
          className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-60 ${
            state === "on" ? "bg-olive" : "bg-ink/25"
          }`}
        >
          <span
            className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${
              state === "on" ? "start-[1.375rem]" : "start-0.5"
            }`}
          />
        </button>
      ) : null}
    </div>
  );
}
