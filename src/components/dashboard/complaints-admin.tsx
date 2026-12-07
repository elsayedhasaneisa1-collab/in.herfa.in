import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { complaints, users } from "@/db/schema";
import { updateComplaintAction } from "@/app/actions/store";
import { ConfirmAction } from "@/components/confirm-action";
import { canAccess } from "@/lib/guard";
import { timeAgo } from "@/lib/utils";

const STATUS: Record<string, string> = { new: "جديدة", reviewed: "تمت المراجعة", closed: "مغلقة" };

export async function ComplaintsAdminSection() {
  const allowed = await canAccess("reports.manage");
  if (!allowed.allowed) redirect("/dashboard?denied=1");
  const rows = await db
    .select({ c: complaints, name: users.name })
    .from(complaints)
    .leftJoin(users, eq(users.id, complaints.userId))
    .orderBy(desc(complaints.createdAt))
    .limit(200);
  return (
    <div className="min-w-0 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl">الشكاوى والاقتراحات</h1>
        <p className="mt-2 text-ink-2">كل رسالة بتوصل من صفحة الشكاوى والاقتراحات.</p>
      </div>
      <ul className="space-y-3">
        {rows.map(({ c, name }) => (
          <li key={c.id} className="card min-w-0 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`chip text-micro ${c.kind === "complaint" ? "border-clay/40 bg-clay/10 text-clay" : "border-teal/40 bg-teal/10 text-teal"}`}>{c.kind === "complaint" ? "شكوى" : "اقتراح"}</span>
              <span className="chip text-micro">{STATUS[c.status] ?? c.status}</span>
              <span className="text-xs text-ink-3">{name ?? "زائر"} • {timeAgo(c.createdAt)}</span>
            </div>
            <h2 className="mt-2 text-lg leading-snug [overflow-wrap:anywhere]">{c.subject}</h2>
            <p className="mt-1 whitespace-pre-line text-sm leading-7 text-ink-2 [overflow-wrap:anywhere]">{c.body}</p>
            {c.contact ? <p className="mt-1 text-xs text-ink-3 [overflow-wrap:anywhere]" dir="ltr">{c.contact}</p> : null}
            <div className="mt-3 flex flex-wrap gap-1.5">
              <form action={updateComplaintAction} className="flex flex-wrap gap-1.5">
                <input type="hidden" name="id" value={c.id} />
                <button name="action" value="reviewed" className="btn btn-outline px-3 py-1.5 text-xs">تمت المراجعة</button>
                <button name="action" value="closed" className="btn btn-outline px-3 py-1.5 text-xs">إغلاق</button>
              </form>
              <ConfirmAction action={updateComplaintAction} fields={[{ name: "id", value: c.id }, { name: "action", value: "delete" }]} title="حذف الرسالة نهائياً؟" confirmLabel="حذف" label="حذف" icon="trash" triggerClassName="btn btn-ghost px-3 py-1.5 text-xs text-clay" busyLabel="جاري الحذف…" />
            </div>
          </li>
        ))}
        {!rows.length ? <li className="rounded-2xl bg-sand-2 p-6 text-center text-sm text-ink-3">مفيش رسائل لسه.</li> : null}
      </ul>
    </div>
  );
}
