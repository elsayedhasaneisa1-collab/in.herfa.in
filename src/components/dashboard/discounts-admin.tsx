import { redirect } from "next/navigation";
import { deleteDiscountCodeAction } from "@/app/actions/store";
import { ConfirmAction } from "@/components/confirm-action";
import { DiscountCodeForm } from "@/components/store-forms";
import { canAccess } from "@/lib/guard";
import { listDiscountCodes } from "@/lib/store";

export async function DiscountsAdminSection() {
  const allowed = await canAccess("payments.manage");
  if (!allowed.allowed) redirect("/dashboard?denied=1");
  const codes = await listDiscountCodes();
  return (
    <div className="min-w-0 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl">أكواد الخصم</h1>
        <p className="mt-2 text-ink-2">الحرفي بيكتب الكود في صفحة الدفع. الكود بيتمسح نهائياً من قاعدة البيانات لما يخلص عدد مرات استخدامه أو تعدّي صلاحيته.</p>
      </div>
      <DiscountCodeForm />
      <section className="card min-w-0 overflow-hidden">
        <h2 className="border-b border-ink/10 p-4 text-lg font-bold">الأكواد الفعّالة ({codes.length.toLocaleString("ar-EG")})</h2>
        <ul className="divide-y divide-ink/10">
          {codes.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 p-3">
              <div className="min-w-0">
                <p className="font-mono font-bold" dir="ltr">{c.code}</p>
                <p className="text-xs text-ink-3">
                  خصم {c.percent.toLocaleString("ar-EG")}% • استُخدم {c.uses.toLocaleString("ar-EG")} من {c.maxUses.toLocaleString("ar-EG")} • ينتهي {c.expiresAt.toLocaleDateString("ar-EG")}
                </p>
              </div>
              <ConfirmAction action={deleteDiscountCodeAction} fields={[{ name: "id", value: c.id }]} title={`حذف الكود ${c.code} نهائياً؟`} description="هيتمسح من قاعدة البيانات ومحدش هيقدر يستخدمه." confirmLabel="حذف" label="حذف" icon="trash" triggerClassName="btn btn-ghost px-2.5 py-1.5 text-xs text-clay" busyLabel="جاري الحذف…" />
            </li>
          ))}
          {!codes.length ? <li className="p-4 text-sm text-ink-3">مفيش أكواد فعّالة.</li> : null}
        </ul>
      </section>
    </div>
  );
}
