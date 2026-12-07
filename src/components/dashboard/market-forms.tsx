"use client";

import { useActionState, useState } from "react";
import { Icon } from "@/components/icons";
import { ImageUploader } from "@/components/image-uploader";
import { LocationFields } from "@/components/location-fields";
import { ConfirmAction } from "@/components/confirm-action";
import { CRAFTS } from "@/lib/design";
import {
  addJobSeekerAction,
  createCraftsmanRequestAction,
  createDiscountCodeAction,
  deleteDiscountCodeAction,
  publishProductAction,
  updateComplaintAction,
  deleteComplaintAction,
  type MarketState,
} from "@/app/actions/market";

function Feedback({ state }: { state?: MarketState }) {
  if (!state?.ok && !state?.error) return null;
  return (
    <p
      role={state.error ? "alert" : "status"}
      className={`rounded-xl px-3 py-2 text-sm ${
        state.error ? "bg-clay/10 text-clay" : "bg-olive/10 text-olive"
      }`}
    >
      {state.ok ?? state.error}
    </p>
  );
}

/* ------------------------------------------------------------------ */
/* Publish / edit a product                                             */
/* ------------------------------------------------------------------ */

export function MarketPublishForm({
  maxImages,
  compact = false,
  product,
}: {
  maxImages: number;
  compact?: boolean;
  product?: {
    id: number;
    title: string;
    description: string;
    price: number;
    city: string;
    area: string;
  };
}) {
  const [state, formAction, pending] = useActionState<MarketState, FormData>(publishProductAction, {});
  const [open, setOpen] = useState(!compact);

  if (compact && !open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn btn-outline px-3 py-2 text-micro">
        <Icon name="gear" className="size-3.5" />
        تعديل
      </button>
    );
  }

  return (
    <form
      action={formAction}
      className={`card min-w-0 space-y-3 p-5 ${compact ? "w-full sm:w-auto" : ""}`}
    >
      <h2 className="text-lg font-bold">{product ? "تعديل المنتج" : "انشر منتج للبيع"}</h2>
      {product ? <input type="hidden" name="id" value={product.id} /> : null}

      <label className="block min-w-0">
        <span className="label">اسم المنتج</span>
        <input
          name="title"
          defaultValue={product?.title ?? ""}
          className="input"
          required
          minLength={3}
          maxLength={120}
          placeholder="مثلاً: مطبخ خشب زان ٣ متر"
        />
      </label>

      <label className="block min-w-0">
        <span className="label">تفاصيل المنتج</span>
        <textarea
          name="description"
          defaultValue={product?.description ?? ""}
          className="input"
          rows={4}
          maxLength={2000}
          placeholder="الخامة، المقاسات، مدة التنفيذ، الضمان، وطريقة التسليم…"
        />
      </label>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="min-w-0">
          <span className="label">السعر (ج.م)</span>
          <input
            name="price"
            type="number"
            min={0}
            max={10000000}
            step={1}
            defaultValue={product?.price ?? 0}
            className="input tabular-nums"
            dir="ltr"
          />
          <span className="mt-1 block text-micro text-ink-3">صفر = السعر حسب الاتفاق.</span>
        </label>
        <div className="min-w-0">
          <ImageUploader
            name="images"
            maxFiles={maxImages}
            label={
              product
                ? `صور جديدة للمنتج (حتى ${maxImages}) — لو رفعت صور هتستبدل القديمة`
                : `صور المنتج من هاتفك (حتى ${maxImages})`
            }
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <LocationFields
          idPrefix={product ? `prod-${product.id}` : "prod"}
          defaultGovernorate={product?.city ?? ""}
          defaultCity={product?.area ?? ""}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" disabled={pending} className="btn btn-clay px-4 py-2.5 text-sm">
          <Icon name="megaphone" className="size-4" />
          {pending ? "جاري النشر…" : product ? "حفظ التعديلات" : "نشر المنتج"}
        </button>
        {compact ? (
          <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost px-3 py-2 text-xs">
            إغلاق
          </button>
        ) : null}
      </div>
      <Feedback state={state} />
      <p className="text-micro leading-6 text-ink-3">
        الصور بتتعالج على السيرفر (تغيير الحجم وإزالة بيانات الموقع EXIF) قبل التخزين، والإدارة تقدر تخفي أو
        تحذف أي منتج مخالف.
      </p>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Craftsman → craftsman request                                        */
/* ------------------------------------------------------------------ */

export function CraftsmanRequestForm({
  allowedOpen,
  openCount,
}: {
  allowedOpen: number;
  openCount: number;
}) {
  const [state, formAction, pending] = useActionState<MarketState, FormData>(
    createCraftsmanRequestAction,
    {},
  );
  const full = openCount >= allowedOpen;

  return (
    <form action={formAction} className="card min-w-0 space-y-3 p-5">
      <h2 className="text-lg font-bold">اطلب حرفي أو خامة</h2>
      <p className="text-micro leading-6 text-ink-3">
        باقتك بتسمح بـ <span className="tabular-nums">{allowedOpen}</span> طلب مفتوح، وعندك{" "}
        <span className="tabular-nums">{openCount}</span>. اكتب مواصفات تفصيلية أو سيبها فاضية وتكون «طلب عام».
      </p>

      <label className="block min-w-0">
        <span className="label">عنوان الطلب</span>
        <input name="title" className="input" required minLength={3} maxLength={120} placeholder="مثلاً: محتاج سباك يعالج تسريب سخان" />
      </label>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="min-w-0">
          <span className="label">الحرفة المطلوبة</span>
          <select name="craft" className="input" defaultValue="">
            <option value="">أي حرفة / غير محدد</option>
            {CRAFTS.map((item) => (
              <option key={item.key} value={item.label}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <div className="min-w-0">
          <span className="label">الميزانية (ج.م) — اختياري</span>
          <div className="flex items-center gap-2">
            <input name="budgetMin" type="number" min={0} className="input tabular-nums" dir="ltr" placeholder="من" />
            <input name="budgetMax" type="number" min={0} className="input tabular-nums" dir="ltr" placeholder="إلى" />
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <LocationFields idPrefix="creq" />
      </div>

      <label className="block min-w-0">
        <span className="label">
          المواصفات <span className="font-normal text-ink-3">(اختياري — سيبها فاضية لو الطلب عام)</span>
        </span>
        <textarea
          name="specs"
          rows={3}
          maxLength={1500}
          className="input"
          placeholder="المقاسات، الخامة، الموعد المطلوب، مكان التنفيذ…"
        />
      </label>

      <button type="submit" disabled={pending || full} className="btn btn-clay px-4 py-2.5 text-sm disabled:opacity-60">
        <Icon name="send" className="size-4" />
        {pending ? "جاري النشر…" : full ? "وصلت لحد باقتك" : "نشر الطلب"}
      </button>
      <Feedback state={state} />
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Job seeker card                                                      */
/* ------------------------------------------------------------------ */

export function JobSeekerForm({
  existing,
  defaultName,
  defaultPhone,
}: {
  existing: {
    id: number;
    name: string;
    phone: string;
    craft: string;
    city: string;
    area: string;
    experienceYears: number;
    note: string;
  } | null;
  defaultName: string;
  defaultPhone: string;
}) {
  const [state, formAction, pending] = useActionState<MarketState, FormData>(addJobSeekerAction, {});

  return (
    <form action={formAction} className="card min-w-0 space-y-3 p-5">
      <h2 className="text-lg font-bold">{existing ? "تعديل بطاقتي" : "انشر إني بدور على شغل"}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="min-w-0">
          <span className="label">الاسم</span>
          <input name="name" defaultValue={existing?.name ?? defaultName} className="input" required maxLength={80} />
        </label>
        <label className="min-w-0">
          <span className="label">رقم الموبايل</span>
          <input name="phone" defaultValue={existing?.phone ?? defaultPhone} className="input" dir="ltr" required maxLength={20} />
        </label>
        <label className="min-w-0">
          <span className="label">الحرفة أو المهارة</span>
          <select name="craft" className="input" defaultValue={existing?.craft ?? ""}>
            <option value="">غير محدد</option>
            {CRAFTS.map((item) => (
              <option key={item.key} value={item.label}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label className="min-w-0">
          <span className="label">سنين الخبرة</span>
          <input
            name="experienceYears"
            type="number"
            min={0}
            max={60}
            defaultValue={existing?.experienceYears ?? 0}
            className="input tabular-nums"
            dir="ltr"
          />
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <LocationFields
          idPrefix="job"
          defaultGovernorate={existing?.city ?? ""}
          defaultCity={existing?.area ?? ""}
        />
      </div>

      <label className="block min-w-0">
        <span className="label">نبذة عنك (اختياري)</span>
        <textarea name="note" rows={3} maxLength={600} className="input" defaultValue={existing?.note ?? ""} placeholder="بتشتغل إيه بالظبط، متاح أنهي أيام، وعندك أدواتك ولا لأ…" />
      </label>

      <button type="submit" disabled={pending} className="btn btn-clay px-4 py-2.5 text-sm">
        <Icon name="briefcase" className="size-4" />
        {pending ? "جاري الحفظ…" : existing ? "حفظ التعديلات" : "نشر البطاقة"}
      </button>
      <Feedback state={state} />
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Team: complaints board                                               */
/* ------------------------------------------------------------------ */

export function ComplaintBoard({
  messages,
}: {
  messages: Array<{
    id: number;
    kind: string;
    name: string;
    phone: string;
    subject: string;
    body: string;
    status: string;
    adminNote: string;
    createdAt: string;
  }>;
}) {
  return (
    <section className="card min-w-0 overflow-hidden">
      <header className="flex items-center justify-between border-b border-ink/10 p-4">
        <h2 className="text-lg font-bold">الشكاوي والاقتراحات</h2>
        <span className="chip text-micro tabular-nums">{messages.length}</span>
      </header>
      <ul className="divide-y divide-ink/10">
        {messages.map((message) => (
          <ComplaintRow key={message.id} message={message} />
        ))}
        {!messages.length ? <li className="p-8 text-center text-sm text-ink-3">مفيش رسائل لسه.</li> : null}
      </ul>
    </section>
  );
}

function ComplaintRow({
  message,
}: {
  message: {
    id: number;
    kind: string;
    name: string;
    phone: string;
    subject: string;
    body: string;
    status: string;
    adminNote: string;
    createdAt: string;
  };
}) {
  return (
    <li className="min-w-0 space-y-3 p-4">
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 font-semibold">
            <span className="chip text-micro">{message.kind === "suggestion" ? "اقتراح" : "شكوى"}</span>
            <span className="chip text-micro">
              {message.status === "closed" ? "مقفولة" : message.status === "reviewed" ? "تحت المراجعة" : "مفتوحة"}
            </span>
            {message.subject}
          </p>
          <p className="mt-1 text-micro text-ink-3">
            {message.name || "زائر"} • <span dir="ltr">{message.phone}</span> •{" "}
            {new Date(message.createdAt).toLocaleString("ar-EG-u-nu-latn")}
          </p>
          <p className="mt-2 max-w-prose text-sm leading-7 text-ink-2 [overflow-wrap:anywhere]">{message.body}</p>
        </div>
        <ConfirmAction
          action={deleteComplaintAction}
          fields={[{ name: "id", value: message.id }]}
          label="حذف"
          icon="close"
          tone="danger"
          triggerClassName="btn btn-ghost shrink-0 px-2.5 py-1.5 text-micro text-clay"
          title="حذف الرسالة؟"
          description="الرسالة هتتمسح نهائياً من اللوحة."
          confirmLabel="حذف"
        />
      </div>

      <form action={updateComplaintAction} className="grid gap-2 sm:grid-cols-[auto_1fr_auto]">
        <input type="hidden" name="id" value={message.id} />
        <select name="status" defaultValue={message.status} className="input w-40 px-2 py-1.5 text-xs">
          <option value="open">مفتوحة</option>
          <option value="reviewed">تحت المراجعة</option>
          <option value="closed">مقفولة</option>
        </select>
        <input
          name="adminNote"
          defaultValue={message.adminNote}
          maxLength={500}
          className="input px-2 py-1.5 text-xs"
          placeholder="ملاحظة الإدارة (اختياري)"
        />
        <button type="submit" className="btn btn-outline px-3 py-2 text-micro">
          <Icon name="check" className="size-3.5" />
          حفظ
        </button>
      </form>
    </li>
  );
}

/* ------------------------------------------------------------------ */
/* Owner: discount codes                                                */
/* ------------------------------------------------------------------ */

export function DiscountCodeBoard({
  codes,
}: {
  codes: Array<{
    code: string;
    kind: string;
    value: number;
    maxUses: number;
    usedCount: number;
    planSlug: string;
    active: boolean;
    expiresAt: string;
    createdAt: string;
    creator: string;
  }>;
}) {
  const [state, formAction, pending] = useActionState<MarketState, FormData>(createDiscountCodeAction, {});

  return (
    <div className="space-y-4">
      <form action={formAction} className="card min-w-0 space-y-3 p-5">
        <h2 className="text-lg font-bold">كود خصم جديد</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="min-w-0">
            <span className="label">الكود</span>
            <input name="code" className="input" dir="ltr" required minLength={4} maxLength={24} placeholder="HERFA-25" />
          </label>
          <label className="min-w-0">
            <span className="label">نوع الخصم</span>
            <select name="kind" className="input" defaultValue="percent">
              <option value="percent">نسبة %</option>
              <option value="amount">مبلغ ثابت (ج.م)</option>
            </select>
          </label>
          <label className="min-w-0">
            <span className="label">القيمة</span>
            <input name="value" type="number" min={1} max={90} className="input tabular-nums" dir="ltr" required />
          </label>
          <label className="min-w-0">
            <span className="label">عدد مرات الاستخدام</span>
            <input name="maxUses" type="number" min={1} max={100000} defaultValue={1} className="input tabular-nums" dir="ltr" />
          </label>
          <label className="min-w-0">
            <span className="label">صالح لمدة (أيام)</span>
            <input name="days" type="number" min={1} max={365} defaultValue={30} className="input tabular-nums" dir="ltr" />
          </label>
          <label className="min-w-0">
            <span className="label">على باقة محددة (اختياري)</span>
            <input name="planSlug" className="input" dir="ltr" maxLength={40} placeholder="starter / gold / فاضي = الكل" />
          </label>
        </div>
        <button type="submit" disabled={pending} className="btn btn-clay px-4 py-2.5 text-sm">
          <Icon name="tag" className="size-4" />
          {pending ? "جاري الإنشاء…" : "إنشاء الكود"}
        </button>
        <Feedback state={state} />
      </form>

      <section className="card min-w-0 overflow-hidden">
        <header className="flex items-center justify-between border-b border-ink/10 p-4">
          <h2 className="text-lg font-bold">الأكواد</h2>
          <span className="chip text-micro tabular-nums">{codes.length}</span>
        </header>
        <ul className="divide-y divide-ink/10">
          {codes.map((code) => (
            <li key={code.code} className="flex min-w-0 flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="font-mono font-bold" dir="ltr">
                  {code.code}
                </p>
                <p className="mt-1 text-micro text-ink-3 tabular-nums">
                  {code.kind === "percent" ? `${code.value}%` : `${code.value} ج.م`} •{" "}
                  {code.usedCount}/{code.maxUses} استخدام • ينتهي{" "}
                  {new Date(code.expiresAt).toLocaleDateString("ar-EG-u-nu-latn")}
                  {code.planSlug ? ` • باقة ${code.planSlug}` : " • كل الباقات"}
                  {code.creator ? ` • أنشأه ${code.creator}` : ""}
                </p>
              </div>
              <ConfirmAction
                action={deleteDiscountCodeAction}
                fields={[{ name: "code", value: code.code }]}
                label="حذف نهائي"
                icon="close"
                tone="danger"
                triggerClassName="btn btn-ghost shrink-0 px-3 py-2 text-micro text-clay"
                title={`حذف الكود ${code.code} نهائياً؟`}
                description="الكود هيتحذف من قاعدة البيانات نهائياً ومش هيرجع تاني."
                confirmLabel="حذف"
              />
            </li>
          ))}
          {!codes.length ? <li className="p-8 text-center text-sm text-ink-3">مفيش أكواد لسه.</li> : null}
        </ul>
      </section>
    </div>
  );
}
