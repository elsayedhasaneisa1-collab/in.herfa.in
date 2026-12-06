"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { submitReview, type PublicState } from "@/app/actions/public";
import { Icon } from "@/components/icons";

export function ReviewForm({
  craftsmanId,
  canReview,
  loggedIn,
  authorName,
  returnTo,
}: {
  craftsmanId: number;
  canReview: boolean;
  loggedIn: boolean;
  authorName: string;
  returnTo: string;
}) {
  const [state, formAction, pending] = useActionState<PublicState, FormData>(submitReview, {});
  const [rating, setRating] = useState(5);

  if (!canReview) {
    return (
      <div className="rounded-2xl border border-ink/10 bg-sand-2 p-5">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-clay/10 text-clay">
            <Icon name="lock" className="size-5" />
          </span>
          <div>
            <p className="font-semibold">التقييم متاح لحسابات العملاء فقط</p>
            <p className="mt-1 text-sm leading-6 text-ink-3">
              {loggedIn
                ? "استخدم حساب عميل لتقييم تجربة الخدمة. التقييم مرتبط بحسابك ولا يمكن نشره باسم مجهول."
                : "سجّل الدخول بحساب العميل حتى يكون تقييمك مرتبطًا بحساب حقيقي."}
            </p>
            {!loggedIn ? (
              <div className="mt-3 flex flex-wrap gap-2">
                <Link
                  href={`/login?next=${encodeURIComponent(returnTo)}`}
                  className="btn btn-primary px-4 py-2 text-xs"
                >
                  <Icon name="lock" className="size-4" />
                  تسجيل الدخول للتقييم
                </Link>
                <Link href="/register" className="btn btn-outline px-4 py-2 text-xs">
                  إنشاء حساب عميل
                </Link>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  if (state.ok) {
    return (
      <div className="rounded-2xl border border-olive/30 bg-olive/10 p-6 text-center">
        <Icon name="check" className="mx-auto size-8 text-olive" strokeWidth={2.4} />
        <p className="mt-2 font-display text-lg">شكرًا لرأيك!</p>
        <p className="text-sm text-ink-2">تم نشر تقييمك وإرسال إشعار للحرفي.</p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="craftsmanId" value={craftsmanId} />
      <input type="hidden" name="rating" value={rating} />
      <p className="rounded-xl bg-sand-2 px-3 py-2 text-xs text-ink-3">
        سيظهر تقييمك باسم <span className="font-semibold text-ink">{authorName}</span> من حسابك.
      </p>

      <div>
        <span className="label">تقييمك</span>
        <div className="flex items-center gap-1" role="group" aria-label="اختر عدد النجوم">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setRating(value)}
              aria-label={`${value} نجوم`}
              aria-pressed={value === rating}
              className="rounded-lg p-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-clay"
            >
              <Icon
                name="star"
                className={`size-6 ${value <= rating ? "text-gold" : "text-ink/20"}`}
                filled={value <= rating}
              />
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="label" htmlFor="review-comment">
          رأيك في الشغل
        </label>
        <textarea
          id="review-comment"
          name="comment"
          className="input min-h-24 resize-y"
          placeholder="اكتب تجربتك مع الحرفي وجودة الخدمة…"
          maxLength={1200}
          required
        />
      </div>

      {state.error ? (
        <p role="alert" className="rounded-xl bg-clay/10 px-3 py-2 text-sm font-medium text-clay">
          {state.error}
        </p>
      ) : null}

      <button type="submit" disabled={pending} className="btn btn-primary w-full disabled:opacity-70">
        <Icon name="star" className="size-4" filled />
        {pending ? "جاري النشر..." : "انشر التقييم"}
      </button>
    </form>
  );
}
