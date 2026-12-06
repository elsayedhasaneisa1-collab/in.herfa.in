"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { submitJobReviewAction, type PublicState } from "@/app/actions/public";
import { Icon } from "@/components/icons";

export function JobReviewForm({
  requestId,
  craftsmanId,
  craftsmanName,
  defaultName = "",canReview=true,returnTo="/account",
}: {
  requestId: number;
  craftsmanId: number;
  craftsmanName: string;
  defaultName?: string;canReview?:boolean;returnTo?:string;
}) {
  const [state, formAction, pending] = useActionState<PublicState, FormData>(
    submitJobReviewAction,
    {},
  );
  const [rating, setRating] = useState(5);

  if(!canReview)return <Link href={`/login?next=${encodeURIComponent(returnTo)}`} className="btn btn-outline text-sm">تسجيل الدخول لتقييم الخدمة</Link>;
  if (state.ok) {
    return (
      <div className="rounded-2xl border border-olive/30 bg-olive/10 p-4 text-sm text-olive">
        شكراً ليك! تم نشر تقييمك الموثّق لـ {craftsmanName}.
      </div>
    );
  }

  return (
    <form action={formAction} className="mt-4 space-y-3 rounded-2xl border border-ink/15 bg-sand-2 p-4">
      <input type="hidden" name="requestId" value={requestId} />
      <input type="hidden" name="craftsmanId" value={craftsmanId} />
      <input type="hidden" name="rating" value={rating} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold">قيّم {craftsmanName} بعد انتهاء الخدمة</p>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((value) => (
            <button aria-label={`${value} نجوم`} key={value} type="button" onClick={() => setRating(value)} className="p-0.5">
              <Icon
                name="star"
                className={`size-5 ${value <= rating ? "text-gold" : "text-ink/20"}`}
                filled={value <= rating}
              />
            </button>
          ))}
        </div>
      </div>

      <p className="text-sm text-ink-3">هيتنشر التقييم باسم حسابك.</p>
      <textarea
        name="comment"
        className="input min-h-20"
        placeholder="احكيلنا تجربتك في الالتزام وجودة الشغل…"
        required
      />
      {state.error ? <p className="text-xs font-semibold text-clay">{state.error}</p> : null}
      <button type="submit" disabled={pending} className="btn btn-primary px-4 py-2 text-xs">
        {pending ? "جاري الإرسال..." : "تأكيد ونشر التقييم"}
      </button>
    </form>
  );
}
