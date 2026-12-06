"use client";
import Link from "next/link";
import { useEffect, useState, useRef } from "react";
import { markNotificationsReadAction } from "@/app/actions/public";
import { Icon } from "@/components/icons";
import { PushToggleView, usePush } from "@/components/push-toggle";
import type { NotificationRow } from "@/db/schema";
import { timeAgo } from "@/lib/utils";
export function NotificationBell({
  items,
  unreadCount,
  pushKey = "",
}: {
  items: NotificationRow[];
  unreadCount: number;
  /** per-session marker so this device's push endpoint is re-bound after each login */
  pushKey?: string;
}) {
  const push = usePush(pushKey);
  const [open, setOpen] = useState(false),
    [rows, setRows] = useState(items),
    [unread, setUnread] = useState(unreadCount),
    [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let active = true;
    const abort = new AbortController();
    const refresh = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch("/api/notifications", {
          cache: "no-store",
          signal: abort.signal,
        });
        if (!res.ok) return;
        const data = await res.json();
        if (active) {
          setRows(data.items);
          setUnread(data.unread);
        }
      } catch {
        /* keep last successful list */
      }
    };
    if (open) void refresh();
    const timer = window.setInterval(refresh, 35000);
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      abort.abort();
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const click = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    };
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", click);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", click);
    };
  }, [open]);
  async function mark() {
    setBusy(true);
    try {
      await markNotificationsReadAction();
      setUnread(0);
      setRows((old) => old.map((r) => ({ ...r, isRead: true })));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label="الإشعارات"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="relative grid size-9 place-items-center rounded-xl border border-ink/15 bg-sand sm:size-10"
      >
        <Icon name="bell" className="size-5" />
        {unread > 0 && (
          <span className="absolute -left-1 -top-1 grid size-5 place-items-center rounded-full bg-clay text-micro font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="notif-menu absolute left-0 top-12 z-50 w-80 overflow-hidden rounded-xl border border-ink/15 bg-sand shadow-pop sm:w-96">
          <div className="flex items-center justify-between border-b border-ink/10 bg-sand-2 px-4 py-3">
            <strong>الإشعارات</strong>
            {unread > 0 && (
              <button
                type="button"
                onClick={mark}
                disabled={busy}
                className="text-xs font-semibold text-clay"
              >
                تحديد الكل كمقروء
              </button>
            )}
          </div>
          <PushToggleView push={push} />
          <ul className="max-h-72 divide-y divide-ink/10 overflow-y-auto">
            {rows.map((r) => (
              <li key={r.id} className={r.isRead ? "" : "bg-clay/5"}>
                <Link
                  href={r.link || "/notifications"}
                  onClick={() => setOpen(false)}
                  className="block px-4 py-3 hover:bg-sand-2"
                >
                  <p className="text-sm font-semibold">{r.title}</p>
                  <p className="text-xs text-ink-3">{r.body}</p>
                  <small className="text-micro text-ink-3">
                    {timeAgo(new Date(r.createdAt))}
                  </small>
                </Link>
              </li>
            ))}
            {!rows.length && (
              <li className="p-6 text-center text-sm text-ink-3">
                مفيش إشعارات حالياً.
              </li>
            )}
          </ul>
          <Link
            href="/notifications"
            onClick={() => setOpen(false)}
            className="block border-t border-ink/10 p-3 text-center text-xs font-bold text-clay"
          >
            <span className="inline-flex items-center gap-1.5">عرض كل الإشعارات <Icon name="arrowLeft" className="inline size-3.5" /></span>
          </Link>
        </div>
      )}
    </div>
  );
}
