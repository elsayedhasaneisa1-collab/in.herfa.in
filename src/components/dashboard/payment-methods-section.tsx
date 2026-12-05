import { redirect } from "next/navigation";
import {
  deletePaymentMethodAction,
  savePaymentMethodAction,
  togglePaymentMethodAction,
} from "@/app/actions/payments";
import { Icon } from "@/components/icons";
import { canAccess } from "@/lib/guard";
import { getAllPaymentMethods, PAYMENT_PROVIDERS, providerLabel } from "@/lib/payments";
import { maskWalletNumber } from "@/lib/security";

function MethodForm({
  method,
}: {
  method?: {
    id: number;
    provider: string;
    accountName: string;
    walletNumber: string;
    instructions: string;
    active: boolean;
    sortOrder: number;
  };
}) {
  return (
    <form action={savePaymentMethodAction} className="grid gap-3 sm:grid-cols-2">
      {method ? <input type="hidden" name="id" value={method.id} /> : null}
      <label>
        <span className="label">نوع المحفظة</span>
        <select name="provider" className="input" defaultValue={method?.provider ?? "vodafone_cash"} required>
          {PAYMENT_PROVIDERS.map((p) => (
            <option key={p.key} value={p.key}>
              {p.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span className="label">اسم صاحب المحفظة</span>
        <input
          name="accountName"
          className="input"
          defaultValue={method?.accountName ?? ""}
          maxLength={120}
          placeholder="الاسم كما يظهر في المحفظة"
          required
        />
      </label>
      <label>
        <span className="label">رقم المحفظة</span>
        <input
          name="walletNumber"
          className="input"
          dir="ltr"
          inputMode="numeric"
          pattern="[0-9]{8,20}"
          defaultValue={method?.walletNumber ?? ""}
          placeholder="01xxxxxxxxx"
          required
        />
      </label>
      <label>
        <span className="label">ترتيب الظهور</span>
        <input
          name="sortOrder"
          type="number"
          min={0}
          max={99}
          className="input"
          defaultValue={method?.sortOrder ?? 0}
        />
      </label>
      <label className="sm:col-span-2">
        <span className="label">تعليمات التحويل (تظهر للحرفي)</span>
        <textarea
          name="instructions"
          className="input min-h-20"
          maxLength={500}
          defaultValue={method?.instructions ?? ""}
          placeholder="حوّل المبلغ على الرقم ثم ارفع صورة الإيصال."
        />
      </label>
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input type="checkbox" name="active" value="true" defaultChecked={method?.active ?? true} className="size-4" />
        مفعّلة وتظهر في صفحة الدفع
      </label>
      <div className="sm:col-span-2">
        <button type="submit" className="btn btn-primary">
          <Icon name={method ? "pencil" : "plus"} className="size-4" />
          {method ? "حفظ التعديلات" : "إضافة وسيلة دفع"}
        </button>
      </div>
    </form>
  );
}

export async function PaymentMethodsSection() {
  const allowed = await canAccess("payment_methods.manage");
  if (!allowed.allowed) redirect("/dashboard?denied=1");
  const methods = await getAllPaymentMethods();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">إدارة وسائل الدفع</h1>
        <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-ink-3">Payment Methods Management</p>
        <p className="mt-2 max-w-2xl text-ink-2">
          أرقام المحافظ اللي هيحوّل عليها الحرفيون، وتظهر فقط للحسابات المسجّلة داخل صفحة الدفع.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {PAYMENT_PROVIDERS.map((provider) => {
          const rows = methods.filter((m) => m.provider === provider.key);
          return (
            <section key={provider.key} className="card p-5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-lg font-bold">
                  <span
                    className="inline-block size-3 rounded-full"
                    style={{ background: provider.accent }}
                    aria-hidden="true"
                  />
                  {provider.label}
                </h2>
                <span className="chip text-[10px]">{rows.length} رقم</span>
              </div>

              {rows.length ? (
                <ul className="mt-4 space-y-3">
                  {rows.map((row) => (
                    <li key={row.id} className="rounded-2xl border border-ink/10 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold">{row.accountName || providerLabel(row.provider)}</p>
                          <p className="font-mono text-sm text-ink-2" dir="ltr">
                            {maskWalletNumber(row.walletNumber)}
                          </p>
                          <p className="mt-1 text-xs text-ink-3">
                            {row.instructions || "بدون تعليمات إضافية"}
                          </p>
                        </div>
                        <span
                          className={`chip text-[10px] ${row.active ? "border-olive text-olive" : "border-ink/20 text-ink-3"}`}
                        >
                          {row.active ? "مفعّلة" : "معطّلة"}
                        </span>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <form action={togglePaymentMethodAction}>
                          <input type="hidden" name="id" value={row.id} />
                          <button type="submit" className="btn btn-outline px-3 py-1.5 text-xs">
                            {row.active ? "تعطيل" : "تفعيل"}
                          </button>
                        </form>
                        <form action={deletePaymentMethodAction}>
                          <input type="hidden" name="id" value={row.id} />
                          <button type="submit" className="btn btn-ghost px-3 py-1.5 text-xs text-clay">
                            حذف
                          </button>
                        </form>
                      </div>

                      <details className="mt-3">
                        <summary className="cursor-pointer text-xs font-semibold text-ink-2">تعديل الرقم</summary>
                        <div className="mt-3">
                          <MethodForm method={row} />
                        </div>
                      </details>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 rounded-2xl border border-dashed border-ink/15 p-4 text-sm text-ink-3">
                  مفيش أرقام {provider.label} مضافة.
                </p>
              )}
            </section>
          );
        })}
      </div>

      <section className="card p-5">
        <h2 className="text-lg font-bold">إضافة رقم جديد</h2>
        <div className="mt-4">
          <MethodForm />
        </div>
      </section>
    </div>
  );
}
