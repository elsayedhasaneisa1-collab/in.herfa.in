import Link from "next/link";
import { redirect } from "next/navigation";
import {
  approvePaymentAction,
  rejectPaymentAction,
  requestReuploadAction,
} from "@/app/actions/payments";
import { Icon } from "@/components/icons";
import { canAccess } from "@/lib/guard";
import { getAdminPayments, paymentStatusMeta, providerLabel, PAYMENT_STATUS } from "@/lib/payments";
import { formatDate, timeAgo } from "@/lib/utils";

export async function PaymentsSection({ status = "pending", page = 1 }: { status?: string; page?: number }) {
  const allowed = await canAccess("payments.manage");
  if (!allowed.allowed) redirect("/dashboard?denied=1");

  const { rows, total, pageSize } = await getAdminPayments(status, page, 10);
  const pages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl">مراجعة المدفوعات</h1>
          <p className="mt-2 text-ink-2">راجع إيصالات التحويل واعتمد الاشتراكات بنفسك.</p>
        </div>
        <span className="chip">{total} طلب</span>
      </div>

      <div className="flex flex-wrap gap-2">
        {[{ key: "pending", label: "قيد المراجعة" }, ...PAYMENT_STATUS.filter((s) => s.key !== "pending"), { key: "all", label: "الكل" }].map(
          (tab) => (
            <Link
              key={tab.key}
              href={`/dashboard/payments?status=${tab.key}`}
              className={`chip transition-colors ${status === tab.key ? "border-clay bg-clay/10 text-clay" : ""}`}
            >
              {tab.label}
            </Link>
          ),
        )}
      </div>

      {rows.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-ink/15 p-12 text-center">
          <Icon name="wallet" className="mx-auto size-9 text-ink/25" />
          <h2 className="mt-3 text-xl">مفيش طلبات في القسم ده</h2>
          <p className="mt-1 text-sm text-ink-3">أي تحويل جديد بيرسل إيصاله هيظهر هنا للمراجعة.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {rows.map(({ payment, userName, userEmail, planName, planPeriod, methodLabel }) => {
            const meta = paymentStatusMeta(payment.status);
            return (
              <article key={payment.id} className="card overflow-hidden">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-ink/10 p-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-bold">{userName}</h2>
                      <span className={`chip text-[10px] ${meta.tone}`}>{meta.label}</span>
                      <span className="chip text-[10px]">#{payment.id}</span>
                    </div>
                    <p className="text-xs text-ink-3" dir="ltr">
                      {userEmail}
                    </p>
                    <p className="mt-2 text-sm text-ink-2">
                      باقة <strong>{planName}</strong> — {payment.amount.toLocaleString("ar-EG-u-nu-latn")} ج.م
                      {planPeriod === "year" ? " / سنة" : planPeriod === "once" ? " مرة واحدة" : " / شهر"}
                    </p>
                  </div>
                  <div className="text-end text-xs text-ink-3">
                    <p>أُرسل {timeAgo(payment.createdAt)}</p>
                    <p>{providerLabel(payment.provider)}</p>
                    {methodLabel ? <p>{methodLabel}</p> : null}
                  </div>
                </div>

                <div className="grid gap-4 p-5 sm:grid-cols-2">
                  <dl className="space-y-2 text-sm">
                    <div className="flex justify-between gap-3">
                      <dt className="text-ink-3">رقم العملية</dt>
                      <dd className="font-mono" dir="ltr">{payment.reference || "—"}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-ink-3">تاريخ التحويل</dt>
                      <dd>{payment.transferDate ? formatDate(payment.transferDate) : "—"}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-ink-3">رقم المحفظة المستلم</dt>
                      <dd className="font-mono" dir="ltr">{payment.walletSnapshot || "—"}</dd>
                    </div>
                    {payment.rejectionReason ? (
                      <div className="rounded-xl bg-clay/10 p-2 text-xs text-clay">
                        سبب الرفض: {payment.rejectionReason}
                      </div>
                    ) : null}
                  </dl>

                  <div>
                    <a
                      href={`/api/receipts/${payment.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="group block overflow-hidden rounded-xl border border-ink/15 bg-sand-2"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`/api/receipts/${payment.id}`}
                        alt={`إيصال الدفع #${payment.id}`}
                        className="h-40 w-full object-cover transition-transform group-hover:scale-[1.02]"
                      />
                    </a>
                    <p className="mt-1 text-[11px] text-ink-3">اضغط على الإيصال لعرضه بالحجم الكامل.</p>
                  </div>
                </div>

                {payment.status === "pending" ? (
                  <div className="grid gap-3 border-t border-ink/10 bg-sand-2/50 p-5 sm:grid-cols-[1fr_auto]">
                    <form action={approvePaymentAction} className="flex flex-wrap items-end gap-2">
                      <input type="hidden" name="id" value={payment.id} />
                      <label className="min-w-40 flex-1">
                        <span className="label">ملاحظة داخلية (اختياري)</span>
                        <input name="note" className="input" maxLength={300} placeholder="تم التحقق من التحويل" />
                      </label>
                      <button type="submit" className="btn btn-primary">
                        <Icon name="check" className="size-4" strokeWidth={2.6} />
                        اعتماد وتفعيل
                      </button>
                    </form>
                    <div className="flex flex-wrap gap-2">
                      <form action={rejectPaymentAction} className="flex flex-wrap items-end gap-2">
                        <input type="hidden" name="id" value={payment.id} />
                        <label>
                          <span className="label">سبب الرفض</span>
                          <input name="reason" className="input" required maxLength={300} placeholder="المبلغ غير مطابق" />
                        </label>
                        <button type="submit" className="btn btn-outline text-clay">
                          رفض
                        </button>
                      </form>
                      <form action={requestReuploadAction} className="flex items-end">
                        <input type="hidden" name="id" value={payment.id} />
                        <input type="hidden" name="reason" value="الإيصال غير واضح — أعد رفعه" />
                        <button type="submit" className="btn btn-ghost">
                          طلب إعادة رفع
                        </button>
                      </form>
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}

      {pages > 1 ? (
        <nav className="flex items-center justify-center gap-2" aria-label="ترقيم الصفحات">
          {Array.from({ length: pages }).slice(0, 10).map((_, i) => (
            <Link
              key={i}
              href={`/dashboard/payments?status=${status}&page=${i + 1}`}
              className={`grid size-9 place-items-center rounded-full border text-sm ${
                page === i + 1 ? "border-clay bg-clay text-white" : "border-ink/15"
              }`}
            >
              {i + 1}
            </Link>
          ))}
        </nav>
      ) : null}
    </div>
  );
}
