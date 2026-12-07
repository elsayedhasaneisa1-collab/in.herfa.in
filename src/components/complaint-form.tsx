"use client";

import { useActionState } from "react";
import { Icon } from "@/components/icons";
import { submitComplaintAction, type MarketState } from "@/app/actions/market";

/** Complaints & suggestions — the owner/team read every message from /dashboard/support. */
export function ComplaintForm({
  defaultName = "",
  defaultPhone = "",
}: {
  defaultName?: string;
  defaultPhone?: string;
}) {
  const [state, formAction, pending] = useActionState<MarketState, FormData>(submitComplaintAction, {});

  return (
    <form action={formAction} className="card space-y-4 p-5 sm:p-6">
      <div>
        <h2 className="text-xl">ابعت شكوى أو اقتراح</h2>
        <p className="mt-1 text-micro leading-6 text-ink-3">
          كل رسالة بتوصل فريق المنصة كإشعار فوري، وبتفضل في لوحة «الشكاوي والاقتراحات» لحد ما تتقفل.
        </p>
      </div>

      <fieldset className="flex flex-wrap gap-2">
        <legend className="label">نوع الرسالة</legend>
        <label className="flex items-center gap-2 rounded-xl border border-ink/12 px-3 py-2 text-sm">
          <input type="radio" name="kind" value="complaint" defaultChecked className="size-4 accent-clay" />
          شكوى
        </label>
        <label className="flex items-center gap-2 rounded-xl border border-ink/12 px-3 py-2 text-sm">
          <input type="radio" name="kind" value="suggestion" className="size-4 accent-clay" />
          اقتراح
        </label>
      </fieldset>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="min-w-0">
          <span className="label">الاسم</span>
          <input name="name" defaultValue={defaultName} maxLength={80} className="input" required />
        </label>
        <label className="min-w-0">
          <span className="label">رقم الموبايل</span>
          <input name="phone" defaultValue={defaultPhone} maxLength={20} dir="ltr" className="input" required />
        </label>
      </div>

      <label className="block min-w-0">
        <span className="label">عنوان الرسالة</span>
        <input name="subject" maxLength={120} className="input" required placeholder="مثلاً: منتج مخالف في السوق" />
      </label>

      <label className="block min-w-0">
        <span className="label">التفاصيل</span>
        <textarea name="body" rows={5} maxLength={2000} className="input" required placeholder="اكتب اللي حصل بالترتيب، ولو فيه رابط أو اسم منتج اذكره." />
      </label>

      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" disabled={pending} className="btn btn-clay px-4 py-2.5 text-sm">
          <Icon name="send" className="size-4" />
          {pending ? "جاري الإرسال…" : "إرسال الرسالة"}
        </button>
        <span className="text-micro text-ink-3">٣ رسائل في الساعة من نفس الجهاز.</span>
      </div>

      {state?.ok ? (
        <p role="status" className="rounded-xl bg-olive/10 px-3 py-2 text-sm text-olive">
          {state.ok}
        </p>
      ) : null}
      {state?.error ? (
        <p role="alert" className="rounded-xl bg-clay/10 px-3 py-2 text-sm text-clay">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
