"use client";

import { useActionState, useState } from "react";
import { Icon } from "@/components/icons";
import { ConfirmAction } from "@/components/confirm-action";
import {
  addInteractionAction,
  addLedgerAction,
  addLessonAction,
  addReminderAction,
  adjustStockAction,
  claimReferralAction,
  completeLessonAction,
  completeReminderAction,
  deleteCustomer,
  deleteInventoryItem,
  markReferralReward,
  saveCourseAction,
  saveCustomerAction,
  saveInventoryItemAction,
  removeAmbassador,
  setAmbassadorAction,
  refreshBadgesAction,
  type GrowthState,
} from "@/app/actions/growth";

function Feedback({ state }: { state?: GrowthState }) {
  if (!state?.ok && !state?.error) return null;
  return (
    <p
      role={state.error ? "alert" : "status"}
      className={`rounded-xl px-3 py-2 text-sm ${state.error ? "bg-clay/10 text-clay" : "bg-olive/10 text-olive"}`}
    >
      {state.ok ?? state.error}
    </p>
  );
}

/* ------------------------------- CRM ------------------------------- */

export function CustomerForm({
  customers,
}: {
  customers: Array<{ id: number; name: string }>;
}) {
  const [state, action, pending] = useActionState<GrowthState, FormData>(saveCustomerAction, {});
  return (
    <form action={action} className="card min-w-0 space-y-3 p-5">
      <h2 className="text-lg font-bold">إضافة عميل لدفترك</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="min-w-0">
          <span className="label">الاسم</span>
          <input name="name" className="input" required maxLength={80} />
        </label>
        <label className="min-w-0">
          <span className="label">الموبايل</span>
          <input name="phone" className="input" dir="ltr" maxLength={20} />
        </label>
        <label className="min-w-0">
          <span className="label">المدينة</span>
          <input name="city" className="input" maxLength={60} />
        </label>
        <label className="min-w-0">
          <span className="label">مستحق عليه (ج.م)</span>
          <input name="totalDue" type="number" min={0} max={10000000} defaultValue={0} className="input tabular-nums" dir="ltr" />
        </label>
      </div>
      <label className="block min-w-0">
        <span className="label">ملاحظات خاصة (تظهر لك فقط)</span>
        <textarea name="notes" className="input" rows={2} maxLength={600} />
      </label>
      <button type="submit" disabled={pending} className="btn btn-clay px-4 py-2.5 text-sm">
        <Icon name="users" className="size-4" />
        {pending ? "جاري الحفظ…" : "حفظ العميل"}
      </button>
      <Feedback state={state} />
      {customers.length ? null : <p className="text-micro text-ink-3">الدفتر فاضي — أضف أول عميل.</p>}
    </form>
  );
}

export function InteractionForm({ customers }: { customers: Array<{ id: number; name: string }> }) {
  const [state, action, pending] = useActionState<GrowthState, FormData>(addInteractionAction, {});
  return (
    <form action={action} className="card min-w-0 space-y-3 p-5">
      <h2 className="text-lg font-bold">تسجيل تعامل</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="min-w-0">
          <span className="label">العميل</span>
          <select name="customerId" className="input" required>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="min-w-0">
          <span className="label">النوع</span>
          <select name="kind" className="input" defaultValue="note">
            <option value="visit">زيارة</option>
            <option value="call">اتصال</option>
            <option value="job">شغل منفّذ</option>
            <option value="payment">دفعة</option>
            <option value="note">ملاحظة</option>
          </select>
        </label>
        <label className="min-w-0">
          <span className="label">المبلغ (اختياري)</span>
          <input name="amount" type="number" min={0} max={10000000} className="input tabular-nums" dir="ltr" />
        </label>
      </div>
      <label className="block min-w-0">
        <span className="label">التفاصيل</span>
        <input name="summary" className="input" required maxLength={400} />
      </label>
      <button type="submit" disabled={pending} className="btn btn-outline px-4 py-2 text-sm">
        <Icon name="check" className="size-4" />
        {pending ? "جاري التسجيل…" : "تسجيل"}
      </button>
      <Feedback state={state} />
    </form>
  );
}

export function ReminderForm({ customers }: { customers: Array<{ id: number; name: string }> }) {
  const [state, action, pending] = useActionState<GrowthState, FormData>(addReminderAction, {});
  return (
    <form action={action} className="card min-w-0 space-y-3 p-5">
      <h2 className="text-lg font-bold">تذكير صيانة</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="min-w-0">
          <span className="label">العنوان</span>
          <input name="title" className="input" required maxLength={120} />
        </label>
        <label className="min-w-0">
          <span className="label">التاريخ</span>
          <input name="dueAt" type="date" className="input" required />
        </label>
        <label className="min-w-0">
          <span className="label">العميل (اختياري)</span>
          <select name="customerId" className="input" defaultValue="">
            <option value="">بدون عميل</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <button type="submit" disabled={pending} className="btn btn-outline px-4 py-2 text-sm">
        <Icon name="calendar" className="size-4" />
        {pending ? "جاري الحفظ…" : "إضافة التذكير"}
      </button>
      <Feedback state={state} />
    </form>
  );
}

export function CustomerDelete({ id, name }: { id: number; name: string }) {
  return (
    <ConfirmAction
      action={deleteCustomer}
      fields={[{ name: "id", value: id }]}
      label="حذف"
      icon="close"
      tone="danger"
      triggerClassName="btn btn-ghost shrink-0 px-2.5 py-1.5 text-micro text-clay"
      title={`حذف ${name} من الدفتر؟`}
      description="كل تعاملات وتذكيرات العميل هتتمسح معاه — دي بياناتك الخاصة ومش بترجع."
      confirmLabel="حذف"
    />
  );
}

export function ReminderComplete({ id }: { id: number }) {
  const [state, action, pending] = useActionState<GrowthState, FormData>(completeReminderAction, {});
  void state;
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <button className="btn btn-ghost px-2.5 py-1.5 text-micro" disabled={pending}>
        <Icon name="check" className="size-3.5" />
        إقفال
      </button>
    </form>
  );
}

/* --------------------------- Inventory/money --------------------------- */

export function LedgerForm() {
  const [state, action, pending] = useActionState<GrowthState, FormData>(addLedgerAction, {});
  return (
    <form action={action} className="card min-w-0 space-y-3 p-5">
      <h2 className="text-lg font-bold">تسجيل إيراد أو مصروف</h2>
      <div className="grid gap-3 sm:grid-cols-4">
        <label className="min-w-0">
          <span className="label">النوع</span>
          <select name="kind" className="input" defaultValue="income">
            <option value="income">إيراد</option>
            <option value="expense">مصروف</option>
          </select>
        </label>
        <label className="min-w-0">
          <span className="label">المبلغ</span>
          <input name="amount" type="number" min={1} max={10000000} required className="input tabular-nums" dir="ltr" />
        </label>
        <label className="min-w-0">
          <span className="label">التصنيف</span>
          <input name="category" className="input" maxLength={60} placeholder="خامات / مواصلات…" />
        </label>
        <label className="min-w-0">
          <span className="label">ملاحظة</span>
          <input name="note" className="input" maxLength={600} />
        </label>
      </div>
      <button type="submit" disabled={pending} className="btn btn-clay px-4 py-2.5 text-sm">
        <Icon name="wallet" className="size-4" />
        {pending ? "جاري التسجيل…" : "تسجيل الحركة"}
      </button>
      <Feedback state={state} />
    </form>
  );
}

export function InventoryForm() {
  const [state, action, pending] = useActionState<GrowthState, FormData>(saveInventoryItemAction, {});
  return (
    <form action={action} className="card min-w-0 space-y-3 p-5">
      <h2 className="text-lg font-bold">إضافة خامة للمخزون</h2>
      <div className="grid gap-3 sm:grid-cols-5">
        <label className="min-w-0 sm:col-span-2">
          <span className="label">اسم الخامة</span>
          <input name="name" className="input" required maxLength={80} />
        </label>
        <label className="min-w-0">
          <span className="label">الوحدة</span>
          <input name="unit" className="input" maxLength={20} defaultValue="قطعة" />
        </label>
        <label className="min-w-0">
          <span className="label">الكمية</span>
          <input name="quantity" type="number" min={0} max={1000000} defaultValue={0} className="input tabular-nums" dir="ltr" />
        </label>
        <label className="min-w-0">
          <span className="label">تنبيه عند</span>
          <input name="lowAt" type="number" min={0} max={100000} defaultValue={3} className="input tabular-nums" dir="ltr" />
        </label>
      </div>
      <button type="submit" disabled={pending} className="btn btn-clay px-4 py-2.5 text-sm">
        <Icon name="tools" className="size-4" />
        {pending ? "جاري الحفظ…" : "حفظ الخامة"}
      </button>
      <Feedback state={state} />
    </form>
  );
}

export function StockAdjust({ id }: { id: number }) {
  const [state, action, pending] = useActionState<GrowthState, FormData>(adjustStockAction, {});
  return (
    <form action={action} className="flex items-center gap-1">
      <input type="hidden" name="id" value={id} />
      <input
        name="delta"
        type="number"
        min={-1000000}
        max={1000000}
        placeholder="±"
        className="input w-20 px-2 py-1.5 text-xs tabular-nums"
        dir="ltr"
        required
      />
      <button className="btn btn-ghost px-2 py-1.5 text-micro" disabled={pending}>
        تعديل
      </button>
      {state?.ok ? <span className="text-micro text-olive">{state.ok}</span> : null}
    </form>
  );
}

export function InventoryDelete({ id, name }: { id: number; name: string }) {
  return (
    <ConfirmAction
      action={deleteInventoryItem}
      fields={[{ name: "id", value: id }]}
      label="حذف"
      icon="close"
      tone="danger"
      triggerClassName="btn btn-ghost px-2 py-1.5 text-micro text-clay"
      title={`حذف «${name}» من المخزون؟`}
      description="الخامة وكميتها هتتشال من مخزونك."
      confirmLabel="حذف"
    />
  );
}

/* ------------------------------ Academy ------------------------------ */

export function LessonComplete({ courseId, lessonId, done }: { courseId: number; lessonId: number; done: boolean }) {
  const [state, action, pending] = useActionState<GrowthState, FormData>(completeLessonAction, {});
  return (
    <form action={action} className="mt-2 flex flex-wrap items-center gap-2">
      <input type="hidden" name="courseId" value={courseId} />
      <input type="hidden" name="lessonId" value={lessonId} />
      <button disabled={pending || done} className="btn btn-outline px-3 py-1.5 text-micro disabled:opacity-60">
        <Icon name="check" className="size-3.5" />
        {done ? "تم" : pending ? "…" : "إتمام الدرس"}
      </button>
      {state?.ok ? <span className="text-micro text-olive">{state.ok}</span> : null}
      {state?.error ? <span className="text-micro text-clay">{state.error}</span> : null}
    </form>
  );
}

export function CourseForm() {
  const [state, action, pending] = useActionState<GrowthState, FormData>(saveCourseAction, {});
  const [courseId, setCourseId] = useState("");
  const [lessonState, lessonAction, lessonPending] = useActionState<GrowthState, FormData>(addLessonAction, {});
  return (
    <div className="card min-w-0 space-y-4 p-5">
      <h2 className="text-lg font-bold">إدارة محتوى الأكاديمية</h2>
      <form action={action} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="min-w-0">
            <span className="label">عنوان الدورة</span>
            <input name="title" className="input" required maxLength={120} />
          </label>
          <label className="min-w-0">
            <span className="label">الحرفة</span>
            <input name="craft" className="input" maxLength={60} />
          </label>
          <label className="min-w-0">
            <span className="label">المستوى</span>
            <select name="level" className="input" defaultValue="beginner">
              <option value="beginner">مبتدئ</option>
              <option value="intermediate">متوسط</option>
              <option value="pro">محترف</option>
            </select>
          </label>
        </div>
        <label className="block min-w-0">
          <span className="label">وصف مختصر</span>
          <textarea name="summary" className="input" rows={2} maxLength={2000} />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="active" defaultChecked className="size-4 accent-clay" />
          منشورة
        </label>
        <button disabled={pending} className="btn btn-clay px-4 py-2 text-sm">
          <Icon name="certificate" className="size-4" />
          {pending ? "…" : "حفظ الدورة"}
        </button>
        <Feedback state={state} />
      </form>

      <form action={lessonAction} className="space-y-3 border-t border-ink/10 pt-3">
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="min-w-0">
            <span className="label">رقم الدورة (ID)</span>
            <input name="courseId" value={courseId} onChange={(e) => setCourseId(e.target.value)} className="input tabular-nums" dir="ltr" required />
          </label>
          <label className="min-w-0">
            <span className="label">عنوان الدرس</span>
            <input name="title" className="input" required maxLength={120} />
          </label>
          <label className="min-w-0">
            <span className="label">المدة (دقيقة)</span>
            <input name="durationMinutes" type="number" min={1} max={600} defaultValue={5} className="input tabular-nums" dir="ltr" />
          </label>
        </div>
        <label className="block min-w-0">
          <span className="label">محتوى الدرس</span>
          <textarea name="body" className="input" rows={3} maxLength={4000} />
        </label>
        <button disabled={lessonPending} className="btn btn-outline px-4 py-2 text-sm">
          <Icon name="check" className="size-4" />
          {lessonPending ? "…" : "إضافة الدرس"}
        </button>
        <Feedback state={lessonState} />
      </form>
    </div>
  );
}

/* ---------------------------- Referrals ---------------------------- */

export function ClaimReferral() {
  const [state, action, pending] = useActionState<GrowthState, FormData>(claimReferralAction, {});
  return (
    <form action={action} className="card min-w-0 space-y-3 p-5">
      <h2 className="text-lg font-bold">عندك كود إحالة؟</h2>
      <div className="flex flex-wrap items-end gap-2">
        <label className="min-w-0 flex-1">
          <span className="label">الكود</span>
          <input name="code" className="input" dir="ltr" maxLength={24} placeholder="H-XXXX" required />
        </label>
        <button disabled={pending} className="btn btn-outline px-4 py-2.5 text-sm">
          {pending ? "…" : "تسجيل الإحالة"}
        </button>
      </div>
      <Feedback state={state} />
    </form>
  );
}

export function AmbassadorForm() {
  const [state, action, pending] = useActionState<GrowthState, FormData>(setAmbassadorAction, {});
  return (
    <form action={action} className="card min-w-0 space-y-3 p-5">
      <h2 className="text-lg font-bold">تعيين سفير</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="min-w-0">
          <span className="label">بريد الحساب</span>
          <input name="email" type="email" className="input" dir="ltr" required maxLength={160} />
        </label>
        <label className="min-w-0 sm:col-span-2">
          <span className="label">المكافأة (تعدّلها من هنا في أي وقت)</span>
          <input name="rewardsNote" className="input" maxLength={600} placeholder="مثلاً: شهر مجاني لكل ٣ إحالات مؤكدة" />
        </label>
      </div>
      <input type="hidden" name="action" value="add" />
      <button disabled={pending} className="btn btn-clay px-4 py-2.5 text-sm">
        <Icon name="crown" className="size-4" />
        {pending ? "…" : "تعيين سفير"}
      </button>
      <Feedback state={state} />
    </form>
  );
}

export function AmbassadorRemove({ email, name }: { email: string; name: string }) {
  return (
    <ConfirmAction
      action={removeAmbassador}
      fields={[
        { name: "email", value: email },
        { name: "action", value: "remove" },
      ]}
      label="إنهاء"
      icon="close"
      tone="danger"
      triggerClassName="btn btn-ghost px-2.5 py-1.5 text-micro text-clay"
      title={`إنهاء صفة السفير عن ${name}؟`}
      description="البادج والمكافآت هتتشال، وسجل الإحالات القديم بيفضل محفوظ."
      confirmLabel="إنهاء"
    />
  );
}

export function ReferralReward({ id }: { id: number }) {
  return (
    <form action={markReferralReward} className="flex flex-wrap items-center gap-1">
      <input type="hidden" name="id" value={id} />
      <select name="status" className="input w-28 px-2 py-1 text-micro" defaultValue="joined">
        <option value="joined">مسجّل</option>
        <option value="qualified">مؤهل</option>
      </select>
      <input name="rewardNote" className="input w-32 px-2 py-1 text-micro" placeholder="المكافأة" maxLength={600} />
      <button className="btn btn-ghost px-2 py-1 text-micro">حفظ</button>
    </form>
  );
}

export function RefreshBadges() {
  const [state, action, pending] = useActionState<GrowthState, FormData>(refreshBadgesAction, {});
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <button disabled={pending} className="btn btn-outline px-3 py-2 text-xs">
        <Icon name="sparkles" className="size-4" />
        {pending ? "…" : "تحديث أوسمتي من أرقامي"}
      </button>
      <span className="text-micro text-ink-3">الشروط محسوبة في السيرفر — مفيش وسام بيتاخد يدوي.</span>
      {state?.ok ? <span className="text-micro text-olive">{state.ok}</span> : null}
      {state?.error ? <span className="text-micro text-clay">{state.error}</span> : null}
    </form>
  );
}
