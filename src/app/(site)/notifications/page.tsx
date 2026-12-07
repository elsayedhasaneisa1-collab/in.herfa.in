import Link from "next/link";
import { redirect } from "next/navigation";
import { Bell, CheckCheck, ChevronLeft } from "lucide-react";
import { and, desc, eq, count, gte } from "drizzle-orm";
import { notificationCutoff } from "@/lib/maintenance";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { currentSessionToken, getCurrentUser } from "@/lib/auth";
import { pushSyncKey } from "@/lib/push";
import { PushToggle } from "@/components/push-toggle";
import { markNotificationsReadAction } from "@/app/actions/public";
import { timeAgo } from "@/lib/utils";
export const metadata = {
  title: "إشعاراتي",
  robots: { index: false, follow: false },
};
export default async function Inbox({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const n = Number((await searchParams).page) || 1;
  // 48h lifespan: older notifications are hidden (and swept) silently
  const where = and(eq(notifications.userId, user.id), gte(notifications.createdAt, notificationCutoff()));
  const [total] = await db
    .select({ n: count() })
    .from(notifications)
    .where(where);
  const last = Math.max(1, Math.ceil(total.n / 25)),
    page = Math.min(last, Math.max(1, Math.floor(n)));
  const rows = await db
    .select()
    .from(notifications)
    .where(where)
    .orderBy(desc(notifications.createdAt), desc(notifications.id))
    .limit(25)
    .offset((page - 1) * 25);
  return (
    <section className="shell max-w-4xl py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="mt-3 text-4xl">إشعاراتي</h1>
        </div>
        <form action={markNotificationsReadAction}>
          <button className="btn btn-outline text-sm">
            <CheckCheck size={17} />
            تحديد الكل كمقروء
          </button>
        </form>
      </div>
      <div className="mt-6">
        <PushToggle syncKey={pushSyncKey(await currentSessionToken())} variant="card" />
      </div>
      <div className="card mt-4 divide-y divide-ink/10 overflow-hidden">
        {rows.map((item) => (
          <Link
            key={item.id}
            href={item.link || "/notifications"}
            className={`flex items-start gap-4 p-5 transition-colors hover:bg-sand-2 ${item.isRead ? "" : "bg-clay/5"}`}
          >
            <Bell className="mt-1 size-5 shrink-0 text-clay" />
            <div className="min-w-0 flex-1">
              <p className="font-bold">{item.title}</p>
              {item.body && (
                <p className="mt-1 text-sm leading-7 text-ink-2">{item.body}</p>
              )}
              <small className="text-ink-3">{timeAgo(item.createdAt)}</small>
            </div>
            <ChevronLeft className="mt-1 size-4" />
          </Link>
        ))}
        {!rows.length && (
          <div className="space-y-3 p-10 text-center">
            <Bell className="mx-auto text-clay" />
            <h2 className="text-xl">مفيش إشعارات لسه</h2>
            <p className="text-sm text-ink-3">
              هتلاقي تحديثات حسابك والطلبات الجديدة هنا.
            </p>
          </div>
        )}
      </div>
      {last > 1 && (
        <nav className="mt-5 flex justify-center gap-4 text-sm">
          {page > 1 && (
            <Link className="btn btn-outline" href={`?page=${page - 1}`}>
              السابق
            </Link>
          )}
          <span>
            {page} / {last}
          </span>
          {page < last && (
            <Link className="btn btn-outline" href={`?page=${page + 1}`}>
              التالي
            </Link>
          )}
        </nav>
      )}
    </section>
  );
}
