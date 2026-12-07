"use client";

import { useActionState, useEffect, useRef } from "react";
import {
  commentProductAction,
  createDiscountCodeAction,
  createJobPostAction,
  createProductAction,
  orderProductAction,
  submitComplaintAction,
  type StoreState,
} from "@/app/actions/store";
import { Icon } from "@/components/icons";
import { ImageUploader } from "@/components/image-uploader";

const initial: StoreState = {};

function Msg({ state }: { state: StoreState }) {
  if (state.error) return <p role="alert" className="rounded-xl bg-clay/10 px-3 py-2 text-sm text-clay">{state.error}</p>;
  if (state.ok) return <p role="status" className="rounded-xl bg-olive/10 px-3 py-2 text-sm text-olive">{state.ok}</p>;
  return null;
}

function Submit({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <button type="submit" disabled={pending} className="btn btn-clay w-full justify-center disabled:opacity-60 sm:w-auto">
      {pending ? "جاري الإرسال…" : children}
    </button>
  );
}

export function ProductForm({
  maxImages,
  commissionPercent,
  categories,
  cities,
}: {
  maxImages: number;
  commissionPercent: number;
  categories: string[];
  cities: string[];
}) {
  const [state, action, pending] = useActionState(createProductAction, initial);
  return (
    <form action={action} className="card space-y-4 p-5 sm:p-6">
      <div>
        <label className="label" htmlFor="pf-title">اسم المنتج</label>
        <input id="pf-title" name="title" required minLength={3} maxLength={100} className="input" placeholder="مثال: ترابيزة خشب زان مستعملة" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="pf-price">السعر (ج.م)</label>
          <input id="pf-price" name="price" type="number" inputMode="numeric" min={1} max={10000000} required className="input" dir="ltr" />
        </div>
        <div>
          <label className="label" htmlFor="pf-cat">القسم</label>
          <select id="pf-cat" name="category" className="input" defaultValue="">
            <option value="">عام</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="pf-city">المحافظة</label>
          <select id="pf-city" name="city" className="input" defaultValue="">
            <option value="">كل المحافظات</option>
            {cities.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="pf-desc">التفاصيل</label>
        <textarea id="pf-desc" name="description" maxLength={2000} rows={5} className="input" placeholder="الحالة، المقاسات، الخامة، طريقة الاستلام…" />
      </div>
      <ImageUploader name="images" maxFiles={maxImages} label={`صور المنتج من الموبايل (حتى ${maxImages.toLocaleString("ar-EG")} صور)`} />
      {commissionPercent > 0 ? (
        <p className="text-xs leading-6 text-ink-3">نسبة المنصة {commissionPercent.toLocaleString("ar-EG")}% من قيمة كل عملية بيع تتم عن طريق المتجر.</p>
      ) : null}
      <Msg state={state} />
      <Submit pending={pending}>
        <Icon name="send" className="size-4" /> نشر المنتج
      </Submit>
    </form>
  );
}

export function OrderForm({ productId, defaultPhone }: { productId: number; defaultPhone: string }) {
  const [state, action, pending] = useActionState(orderProductAction, initial);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="productId" value={productId} />
      <div className="grid grid-cols-[6rem_1fr] gap-2">
        <div>
          <label className="label" htmlFor="of-q">الكمية</label>
          <input id="of-q" name="quantity" type="number" min={1} max={20} defaultValue={1} className="input" dir="ltr" />
        </div>
        <div>
          <label className="label" htmlFor="of-phone">موبايلك</label>
          <input id="of-phone" name="phone" required defaultValue={defaultPhone} inputMode="tel" className="input" dir="ltr" />
        </div>
      </div>
      <textarea name="note" maxLength={300} rows={2} className="input" placeholder="ملاحظة للبائع (اختياري)" aria-label="ملاحظة للبائع" />
      <Msg state={state} />
      <Submit pending={pending}>
        <Icon name="wallet" className="size-4" /> اطلب الشراء
      </Submit>
    </form>
  );
}

export function CommentForm({ productId }: { productId: number }) {
  const [state, action, pending] = useActionState(commentProductAction, initial);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} className="space-y-2">
      <input type="hidden" name="productId" value={productId} />
      <textarea name="body" required maxLength={500} rows={2} className="input" placeholder="اكتب تعليقك أو سؤالك للبائع…" aria-label="تعليقك" />
      <div className="flex flex-wrap items-center gap-2">
        <Submit pending={pending}>تعليق</Submit>
        {state.error ? <span className="text-sm text-clay">{state.error}</span> : null}
      </div>
    </form>
  );
}

export function JobPostForm({
  canHire,
  hireNote,
  crafts,
  cities,
  defaultPhone,
  defaultKind,
}: {
  canHire: boolean;
  hireNote: string;
  crafts: string[];
  cities: string[];
  defaultPhone: string;
  defaultKind: "hiring" | "seeking";
}) {
  const [state, action, pending] = useActionState(createJobPostAction, initial);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} className="card space-y-4 p-5">
      <fieldset className="grid gap-2 sm:grid-cols-2">
        <legend className="label">نوع الإعلان</legend>
        <label className={`flex items-start gap-2 rounded-xl border border-ink/15 p-3 text-sm ${canHire ? "cursor-pointer" : "opacity-60"}`}>
          <input type="radio" name="kind" value="hiring" defaultChecked={canHire && defaultKind === "hiring"} disabled={!canHire} className="mt-1 accent-clay" />
          <span>
            <span className="block font-semibold">طلب حرفي جديد</span>
            <span className="text-xs text-ink-3">{hireNote}</span>
          </span>
        </label>
        <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-ink/15 p-3 text-sm">
          <input type="radio" name="kind" value="seeking" defaultChecked={!canHire || defaultKind === "seeking"} className="mt-1 accent-clay" />
          <span>
            <span className="block font-semibold">بدوّر على شغل</span>
            <span className="text-xs text-ink-3">حرفي أو شاب عايز يشتغل ويتعلم</span>
          </span>
        </label>
      </fieldset>
      <div>
        <label className="label" htmlFor="jf-title">العنوان</label>
        <input id="jf-title" name="title" required minLength={3} maxLength={100} className="input" placeholder="مثال: مطلوب صنايعي نجارة بخبرة سنتين" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="jf-craft">الحرفة</label>
          <select id="jf-craft" name="craft" className="input" defaultValue="">
            <option value="">أي حرفة</option>
            {crafts.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="jf-city">المحافظة</label>
          <select id="jf-city" name="city" className="input" defaultValue="">
            <option value="">أي محافظة</option>
            {cities.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="jf-phone">موبايل التواصل</label>
          <input id="jf-phone" name="phone" required defaultValue={defaultPhone} inputMode="tel" className="input" dir="ltr" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="jf-details">المواصفات <span className="font-normal text-ink-3">(اختياري — اتركها فاضية لطلب عام)</span></label>
        <textarea id="jf-details" name="details" maxLength={1500} rows={4} className="input" placeholder="الخبرة المطلوبة، المواعيد، الأجر المتوقع…" />
      </div>
      <Msg state={state} />
      <Submit pending={pending}>
        <Icon name="megaphone" className="size-4" /> نشر الإعلان
      </Submit>
    </form>
  );
}

export function ComplaintForm({ signedIn }: { signedIn: boolean }) {
  const [state, action, pending] = useActionState(submitComplaintAction, initial);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} className="card space-y-4 p-5 sm:p-6">
      <fieldset className="grid grid-cols-2 gap-2">
        <legend className="label">نوع الرسالة</legend>
        <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-ink/15 px-3 py-2.5 text-sm">
          <input type="radio" name="kind" value="complaint" defaultChecked className="accent-clay" /> شكوى
        </label>
        <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-ink/15 px-3 py-2.5 text-sm">
          <input type="radio" name="kind" value="suggestion" className="accent-clay" /> اقتراح
        </label>
      </fieldset>
      <div>
        <label className="label" htmlFor="cf-subject">العنوان</label>
        <input id="cf-subject" name="subject" required minLength={3} maxLength={120} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="cf-body">التفاصيل</label>
        <textarea id="cf-body" name="body" required minLength={10} maxLength={2000} rows={6} className="input" />
      </div>
      {!signedIn ? (
        <div>
          <label className="label" htmlFor="cf-contact">إيميل أو موبايل للرد</label>
          <input id="cf-contact" name="contact" required maxLength={120} className="input" dir="ltr" />
        </div>
      ) : null}
      {/* honeypot — hidden from people, filled by bots */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <Msg state={state} />
      <Submit pending={pending}>
        <Icon name="send" className="size-4" /> إرسال
      </Submit>
    </form>
  );
}

export function DiscountCodeForm() {
  const [state, action, pending] = useActionState(createDiscountCodeAction, initial);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} className="card grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4">
      <div>
        <label className="label" htmlFor="dc-code">الكود</label>
        <input id="dc-code" name="code" required minLength={4} maxLength={24} pattern="[A-Za-z0-9\-]+" className="input uppercase" dir="ltr" placeholder="RAMADAN25" />
      </div>
      <div>
        <label className="label" htmlFor="dc-pct">نسبة الخصم %</label>
        <input id="dc-pct" name="percent" type="number" min={1} max={100} required className="input" dir="ltr" />
      </div>
      <div>
        <label className="label" htmlFor="dc-uses">عدد مرات الاستخدام</label>
        <input id="dc-uses" name="maxUses" type="number" min={1} max={100000} defaultValue={1} required className="input" dir="ltr" />
      </div>
      <div>
        <label className="label" htmlFor="dc-exp">ينتهي في</label>
        <input id="dc-exp" name="expiresAt" type="date" required className="input" dir="ltr" />
      </div>
      <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap items-center gap-3">
        <Submit pending={pending}>إنشاء الكود</Submit>
        <Msg state={state} />
      </div>
    </form>
  );
}
