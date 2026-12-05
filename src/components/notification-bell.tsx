"use client";

import Link from "next/link";
import { useState } from "react";
import { markNotificationsReadAction } from "@/app/actions/public";
import { Icon } from "@/components/icons";
import type { NotificationRow } from "@/db/schema";
import { timeAgo } from "@/lib/utils";

export function NotificationBell({
  items,
  unreadCount,
}: {
  items: NotificationRow[];
  unreadCount: number;
}) {
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(unreadCount);

  async function markAll() {
    setUnread(0);
    await markNotificationsReadAction();
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="الإشعارات"
        className="relative grid size-10 place-items-center rounded-full border border-ink/15 bg-[#fffdf8] transition-colors hover:border-clay"
      >
        <Icon name="bell" className="size-4.5" />
        {unread > 0 ? (
          <span className="absolute -left-1 -top-1 grid size-5 place-items-center rounded-full bg-clay text-[10px] font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute left-0 top-12 z-50 w-80 overflow-hidden rounded-2xl border border-ink/15 bg-[#fffdf8] shadow-pop sm:w-96">
          <div className="flex items-center justify-between border-b border-ink/10 bg-sand-2 px-4 py-3">
            <span className="font-display text-base">الإشعارات</span>
            {unread > 0 ? (
              <button type="button" onClick={markAll} className="text-xs font-semibold text-clay">
                تحديد الكل كمقروء
              </button>
            ) : null}
          </div>
          <ul className="max-h-80 divide-y divide-ink/10 overflow-y-auto">
            {items.map((item) => (
              <li key={item.id} className={item.isRead ? "opacity-75" : "bg-clay/5"}>
                <Link
                  href={item.link || "/"}
                  onClick={() => setOpen(false)}
                  className="block px-4 py-3 transition-colors hover:bg-sand-2"
                >
                  <p className="text-sm font-semibold">{item.title}</p>
                  {item.body ? <p className="mt-0.5 text-xs text-ink-2">{item.body}</p> : null}
                  <p className="mt-1 text-[10px] text-ink-3">{timeAgo(item.createdAt)}</p>
                </Link>
              </li>
            ))}
            {!items.length ? (
              <li className="p-6 text-center text-sm text-ink-3">مفيش إشعارات حالياً.</li>
            ) : null}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
