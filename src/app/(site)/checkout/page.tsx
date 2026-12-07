import Link from "next/link";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { craftsmen, plans } from "@/db/schema";
import { CheckoutForm } from "@/components/checkout-form";
import { Icon } from "@/components/icons";
import { getCurrentUser } from "@/lib/auth";
import { canAccess, workspaceCraftsmanId } from "@/lib/guard";
import { getActivePaymentMethods, getPaymentsForUser, paymentStatusMeta, providerLabel } from "@/lib/payments";
import { timeAgo } from "@/lib/utils";

export const metadata = { title: "إتمام الاشتراك", robots: { index: false, follow: false } };

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const access = await canAccess("subscription.manage");
  // Plans belong to craftsmen. A platform-only account (the owner) monitors payments instead
  // of buying a subscription for itself.
  if (!(await workspaceCraftsmanId(user.id))) redirect("/dashboard/payments");
  if (!access.allowed) redirect("/dashboard?denied=1");

  const [methods, planRows, myCraftsman, history] = await Promise.all([
    getActivePaymentMethods(),
    db.select().from(plans).where(eq(plans.active, true)).orderBy(plans.sortOrder).limit(30),
    db.select({ id: craftsmen.id }).from(craftsmen).where(eq(craftsmen.userId, user.id)).limit(1),
    getPaymentsForUser(user.id),
  ]);

  if (!myCraftsman.length) {
    return (
      <section className="shell py-14">
        <div className="card mx-auto max-w-lg p-8 text-center">
          <Icon name="idcard" className="mx-auto size-9 text-ink/25" />
          <h1 className="mt-3 text-2xl">الدفع مخصص لحسابات الحرفيين</h1>
          <p className="mt-2 text-sm text-ink-2">
            حسابك إداري ولا يملك ملفًا حرفيًا، لذلك لا يحتاج دفع اشتراك.
          </p>
          <Link href="/dashboard" className="btn btn-primary mt-5">
            رجوع للوحة التحكم
          </Link>
        </div>
      </section>
    );
  }

  const paidPlans = planRows.filter((p) => p.price > 0);
  const slug = typeof sp.plan === "string" ? sp.plan : "";
  const selected = paidPlans.find((p) => p.slug === slug) ?? paidPlans[0] ?? null;

  const pending = history.find((h) => h.payment.status === "pending");

  return (
    <section className="shell py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-ink-3">الاشتراك</p>
          <h1 className="mt-1 text-3xl sm:text-4xl">إتمام الدفع</h1>
        </div>
        <Link href="/dashboard/subscription" className="btn btn-outline px-3 py-2 text-xs">
          <Icon name="arrowRight" className="size-4" />
          رجوع للاشتراك
        </Link>
      </div>

      {pending ? (
        <div className="card mt-6 border-gold/40 bg-gold/5 p-5">
          <div className="flex items-center gap-3">
            <Icon name="clock" className="size-5 text-[#8a6412]" />
            <div>
              <p className="font-semibold">عندك طلب دفع قيد المراجعة</p>
              <p className="text-sm text-ink-2">
                طلب رقم #{pending.payment.id} — {pending.planName} — {pending.payment.amount} ج.م — أُرسل{" "}
                {timeAgo(pending.payment.createdAt)}.
              </p>
            </div>
          </div>
          <p className="mt-3 text-xs text-ink-3">
            يتم تفعيل الباقة بعد مراجعة التحويل. لو محتاج تعدّل البيانات، تواصل مع الدعم.
          </p>
        </div>
      ) : null}

      {!selected ? (
        <div className="card mt-6 p-8 text-center">
          <Icon name="crown" className="mx-auto size-9 text-ink/25" />
          <h2 className="mt-3 text-xl">لا توجد باقات مدفوعة متاحة حاليًا</h2>
          <p className="mt-1 text-sm text-ink-3">تقدر تكمل على الباقة المجانية أو ترجع لاحقًا.</p>
        </div>
      ) : methods.length === 0 ? (
        <div className="card mt-6 p-8 text-center">
          <Icon name="wallet" className="mx-auto size-9 text-ink/25" />
          <h2 className="mt-3 text-xl">الدفع بالمحافظ غير متاح حاليًا</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-ink-2">
            جارٍ تحديث وسائل الدفع. تقدر ترجع بعد شوية أو تتواصل مع الدعم لتفعيل الباقة.
          </p>
        </div>
      ) : (
        <div className="mt-6">
          <CheckoutForm
            methods={methods.map((m) => ({
              id: m.id,
              provider: m.provider,
              accountName: m.accountName,
              walletNumber: m.walletNumber,
              instructions: m.instructions,
            }))}
            plan={{ slug: selected.slug, name: selected.name, price: selected.price, period: selected.period }}
            idempotencyKey={crypto.randomUUID()}
          />

          {paidPlans.length > 1 ? (
            <div className="mt-6 flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-ink-3">باقة تانية؟</span>
              {paidPlans.map((p) => (
                <Link
                  key={p.id}
                  href={`/checkout?plan=${p.slug}`}
                  className={`chip ${p.slug === selected.slug ? "border-clay text-clay" : ""}`}
                >
                  {p.name} — {p.price} ج.م
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      )}

      {history.length ? (
        <div className="mt-10">
          <h2 className="text-xl">سجل المدفوعات</h2>
          <div className="card mt-3 overflow-hidden">
            <ul className="divide-y divide-ink/10">
              {history.map(({ payment, planName }) => {
                const meta = paymentStatusMeta(payment.status);
                return (
                  <li key={payment.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
                    <div>
                      <p className="font-semibold">
                        {planName} — {payment.amount} ج.م
                      </p>
                      <p className="text-xs text-ink-3">
                        {providerLabel(payment.provider)} • {timeAgo(payment.createdAt)}
                        {payment.reference ? ` • ${payment.reference}` : ""}
                      </p>
                      {payment.rejectionReason ? (
                        <p className="mt-1 text-xs text-clay">سبب الرفض: {payment.rejectionReason}</p>
                      ) : null}
                    </div>
                    <span className={`chip text-micro ${meta.tone}`}>{meta.label}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      ) : null}
    </section>
  );
}
