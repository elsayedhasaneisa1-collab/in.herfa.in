"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { submitPaymentAction, type ActionState } from "@/app/actions/payments";
import { checkDiscountAction } from "@/app/actions/store";
import { Icon } from "@/components/icons";

type Method = {
  id: number;
  provider: string;
  accountName: string;
  walletNumber: string;
  instructions: string;
};

const initial: ActionState = {};

async function compressImage(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("read"));
    reader.readAsDataURL(file);
  });
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("decode"));
    image.src = dataUrl;
  });
  const scale = Math.min(1, 1400 / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) return dataUrl;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.8);
}

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          setCopied(false);
        }
      }}
      className="btn btn-outline px-3 py-1.5 text-xs"
    >
      <Icon name={copied ? "check" : "download"} className="size-3.5" />
      {copied ? "تم النسخ" : "نسخ الرقم"}
    </button>
  );
}

export function CheckoutForm({
  methods,
  plan,
  idempotencyKey,
}: {
  methods: Method[];
  plan: { slug: string; name: string; price: number; period: string };
  idempotencyKey: string;
}) {
  const [state, action, pending] = useActionState(submitPaymentAction, initial);
  const [methodId, setMethodId] = useState<number>(methods[0]?.id ?? 0);
  const [receipt, setReceipt] = useState("");
  const [fileName, setFileName] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [code, setCode] = useState("");
  const [discount, setDiscount] = useState<{ code: string; percent: number } | null>(null);
  const [codeMsg, setCodeMsg] = useState("");
  const [checking, setChecking] = useState(false);
  const finalPrice = discount ? Math.max(0, plan.price - Math.round((plan.price * discount.percent) / 100)) : plan.price;
  async function applyCode() {
    const value = code.trim().toUpperCase();
    if (value.length < 4) return setCodeMsg("اكتب الكود كامل.");
    setChecking(true);
    setCodeMsg("");
    try {
      const res = await checkDiscountAction(value);
      if (res.percent) {
        setDiscount({ code: value, percent: res.percent });
        setCodeMsg(`تم تطبيق خصم ${res.percent}%`);
      } else {
        setDiscount(null);
        setCodeMsg(res.error ?? "الكود غير صحيح.");
      }
    } finally {
      setChecking(false);
    }
  }
  const fileRef = useRef<HTMLInputElement>(null);
  const selected = methods.find((m) => m.id === methodId) ?? methods[0];

  if (state.success) {
    return (
      <div className="card p-8 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-olive/15 text-olive">
          <Icon name="check" className="size-7" strokeWidth={2.6} />
        </span>
        <h2 className="mt-4 text-2xl">تم استلام طلب الدفع وجارٍ مراجعته</h2>
        <p className="mt-2 text-sm text-ink-2">
          هيتم تفعيل الباقة بعد التأكد من التحويل. تقدر تتابع الحالة من صفحة الاشتراك.
        </p>
        <Link href="/dashboard/subscription" className="btn btn-primary mt-5">
          متابعة الاشتراك
        </Link>
      </div>
    );
  }

  return (
    <form action={action} className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
      <input type="hidden" name="plan" value={plan.slug} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <input type="hidden" name="methodId" value={methodId} />
      <input type="hidden" name="receipt" value={receipt} />

      <section className="card p-5">
        <h2 className="text-lg font-bold">بيانات التحويل</h2>
        <p className="mt-1 text-xs text-ink-3">حوّل المبلغ من محفظتك، وبعدها سجّل بيانات العملية.</p>

        <div className="mt-4 grid gap-2">
          {methods.map((method) => (
            <label
              key={method.id}
              className={`flex cursor-pointer flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 transition-colors ${
                methodId === method.id ? "border-clay bg-clay/5" : "border-ink/12"
              }`}
            >
              <span className="flex items-center gap-3">
                <input
                  type="radio"
                  name="methodChoice"
                  value={method.id}
                  checked={methodId === method.id}
                  onChange={() => setMethodId(method.id)}
                  className="size-4"
                />
                <span>
                  <span className="block font-semibold">{method.accountName || "محفظة إلكترونية"}</span>
                  <span className="block font-mono text-sm text-ink-2" dir="ltr">
                    {method.walletNumber}
                  </span>
                  {method.instructions ? (
                    <span className="mt-0.5 block max-w-sm text-micro text-ink-3">{method.instructions}</span>
                  ) : null}
                </span>
              </span>
              <CopyButton value={method.walletNumber} />
            </label>
          ))}
        </div>

        <div className="mt-5 rounded-2xl bg-sand-2 p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-ink-3">المبلغ المطلوب</span>
            <span className="text-end">
              {discount ? (
                <s className="me-2 text-sm text-ink-3">{plan.price.toLocaleString("ar-EG-u-nu-latn")}</s>
              ) : null}
              <strong className="font-display text-2xl text-clay">{finalPrice.toLocaleString("ar-EG-u-nu-latn")} ج.م</strong>
            </span>
          </div>
          <p className="mt-1 text-micro text-ink-3">
            المبلغ ثابت حسب باقة «{plan.name}» — لا يمكن تعديله من هنا.
          </p>
          <div className="mt-3 flex gap-2">
            <label className="sr-only" htmlFor="discount-code">كود الخصم</label>
            <input
              id="discount-code"
              value={code}
              onChange={(e) => {
                setCode(e.target.value.replace(/[^A-Za-z0-9-]/g, "").slice(0, 24));
                setDiscount(null);
                setCodeMsg("");
              }}
              placeholder="كود خصم (اختياري)"
              className="input min-w-0 flex-1 uppercase"
              dir="ltr"
              autoComplete="off"
            />
            <button type="button" onClick={applyCode} disabled={checking || !code} className="btn btn-outline shrink-0 px-4 text-sm disabled:opacity-50">
              {checking ? "…" : "تطبيق"}
            </button>
          </div>
          {codeMsg ? <p className={`mt-1 text-xs ${discount ? "text-olive" : "text-clay"}`}>{codeMsg}</p> : null}
          <input type="hidden" name="discountCode" value={discount?.code ?? ""} />
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label>
            <span className="label">رقم العملية</span>
            <input
              name="reference"
              className="input"
              dir="ltr"
              required
              minLength={4}
              maxLength={40}
              placeholder="مثال: 123456789"
            />
          </label>
          <label>
            <span className="label">تاريخ التحويل</span>
            <input
              name="transferDate"
              type="date"
              className="input"
              required
              max={new Date().toISOString().slice(0, 10)}
            />
          </label>
        </div>

        <div className="mt-4">
          <span className="label">صورة الإيصال</span>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="input"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              setUploadError("");
              if (!file) return;
              if (file.size > 8 * 1024 * 1024) {
                setUploadError("الصورة كبيرة — الحد الأقصى 8 ميجا.");
                setReceipt("");
                return;
              }
              try {
                const compressed = await compressImage(file);
                setReceipt(compressed);
                setFileName(file.name);
              } catch {
                setUploadError("تعذّر قراءة الصورة، جرّب صورة تانية.");
              }
            }}
            required={!receipt}
          />
          {receipt ? (
            <div className="mt-2 flex items-center gap-3 rounded-xl border border-olive/40 bg-olive/5 p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={receipt} alt="معاينة الإيصال" className="size-14 rounded-lg object-cover" />
              <span className="text-xs text-olive">تم إرفاق: {fileName || "الإيصال"}</span>
            </div>
          ) : null}
          {uploadError ? <p className="mt-1 text-xs font-semibold text-clay">{uploadError}</p> : null}
        </div>

        {state.error ? <p className="mt-3 text-sm font-semibold text-clay">{state.error}</p> : null}

        <button type="submit" disabled={pending || !selected} className="btn btn-primary mt-5 w-full disabled:opacity-60">
          <Icon name="send" className="size-4" />
          {pending ? "جارٍ الإرسال…" : "إرسال طلب الدفع"}
        </button>
        <p className="mt-2 text-center text-micro text-ink-3">
          مش هيتم تفعيل الباقة تلقائيًا — بتراجع أولًا.
        </p>
      </section>

      <aside className="space-y-4">
        <div className="card p-5">
          <h2 className="text-lg font-bold">ملخص الطلب</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-ink-3">الباقة</dt>
              <dd className="font-semibold">{plan.name}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-ink-3">الدورة</dt>
              <dd>{plan.period === "year" ? "سنوي" : plan.period === "once" ? "مرة واحدة" : "شهري"}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-ink-3">الإجمالي</dt>
              <dd className="font-bold">{plan.price.toLocaleString("ar-EG-u-nu-latn")} ج.م</dd>
            </div>
          </dl>
        </div>

        <div className="card p-5 text-sm leading-7 text-ink-2">
          <h2 className="text-base font-bold text-ink">خطوات الدفع</h2>
          <ol className="mt-2 list-inside list-decimal space-y-1 text-xs">
            <li>حوّل المبلغ على رقم المحفظة المختار.</li>
            <li>سجّل رقم العملية وتاريخ التحويل.</li>
            <li>ارفع صورة الإيصال.</li>
          </ol>
        </div>
      </aside>
    </form>
  );
}
