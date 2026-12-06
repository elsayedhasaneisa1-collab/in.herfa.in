"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { submitJobReviewAction, type PublicState } from "@/app/actions/public";
import { Icon } from "@/components/icons";

export function JobReviewForm({
  requestId,
  craftsmanId,
  craftsmanName,
  defaultName = "",
  canReview,
  returnTo,
}: {
  requestId: number;
  craftsmanId: number;
  craftsmanName: string;
  defaultName?: string;
  canReview: boolean;
  returnTo: string;
}) {
  const [state, formAction, pending] = useActionState<PublicState, FormData>(
    submitJobReviewAction,
    {},
  );
  const [rating, setRating] = useState(5);

  if (!canReview) {
    return (
      <div id={`review-${requestId}`} className="mt-4 rounded-2xl border border-ink/15 bg-sand-2 p-4">
        <p className="font-semibold">سجّل الدخول بحساب العميل لتقييم الخدمة</p>
        <p className="mt-1 text-xs leading-6 text-ink-3">
          التقييم مرتبط بطلب مكتمل وحساب العميل الذي أنشأه، ولا يمكن إرساله كزائر.
        </p>
        <Link href={`/login?next=${encodeURIComponent(returnTo)}`} className="btn btn-primary mt-3 px-4 py-2 text-xs">
          <Icon name="lock" className="size-4" />
          تسجيل الدخول للتقييم
        </Link>
      </div>
    );
  }

  if (state.ok) {
    return (
      <div id={`review-${requestId}`} className="mt-4 rounded-2xl border border-olive/30 bg-olive/10 p-4 text-sm text-olive">
        شكراً ليك يا {defaultName}! تم نشر تقييمك الموثّق لـ {craftsmanName} وإرسال إشعار للحرفي.
      </div>
    );
  }

  return (
    <form
      id={`review-${requestId}`}
      action={formAction}
      className="mt-4 space-y-3 rounded-2xl border border-ink/15 bg-sand-2 p-4"
    >
      <input type="hidden" name="requestId" value={requestId} />
      <input type="hidden" name="craftsmanId" value={craftsmanId} />
      <input type="hidden" name="rating" value={rating} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold">قيّم {craftsmanName} بعد انتهاء الخدمة</p>
          <p className="mt-1 text-xs text-ink-3">سيظهر باسم {defaultName} من حسابك.</p>
        </div>
        <div className="flex items-center gap-1" role="group" aria-label="اختر عدد النجوم">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setRating(value)}
              aria-label={`${value} نجوم`}
              aria-pressed={value === rating}
              className="rounded-lg p-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-clay"
            >
              <Icon
                name="star"
                className={`size-5 ${value <= rating ? "text-gold" : "text-ink/20"}`}
                filled={value <= rating}
              />
            </button>
          ))}
        </div>
      </div>

      <textarea
        name="comment"
        className="input min-h-20"
        placeholder="احكيلنا تجربتك في الالتزام وجودة الشغل…"
        maxLength={1200}
        required
      />
      {state.error ? <p role="alert" className="text-xs font-semibold text-clay">{state.error}</p> : null}
      <button type="submit" disabled={pending} className="btn btn-primary px-4 py-2 text-xs">
        {pending ? "جاري الإرسال..." : "تأكيد ونشر التقييم"}
      </button>
    </form>
  );
}
