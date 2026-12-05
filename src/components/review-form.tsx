"use client";

import { useActionState, useState } from "react";
import { submitReview, type PublicState } from "@/app/actions/public";
import { Icon } from "@/components/icons";

export function ReviewForm({ craftsmanId }: { craftsmanId: number }) {
  const [state, formAction, pending] = useActionState<PublicState, FormData>(submitReview, {});
  const [rating, setRating] = useState(5);

  if (state.ok) {
    return (
      <div className="rounded-2xl border border-olive/30 bg-olive/10 p-6 text-center">
        <Icon name="check" className="mx-auto size-8 text-olive" strokeWidth={2.4} />
        <p className="mt-2 font-display text-lg">شكراً رأيك!</p>
        <p className="text-sm text-ink-2">التقييم اتنشر وتقدر تشوفه تحت على طول.</p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="craftsmanId" value={craftsmanId} />
      <input type="hidden" name="rating" value={rating} />

      <div>
        <span className="label">تقييمك</span>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setRating(value)}
              aria-label={`${value} نجوم`}
              className="p-0.5"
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
        <label className="label" htmlFor="review-author">
          اسمك
        </label>
        <input id="review-author" name="authorName" className="input" placeholder="محمد من المعادي" required />
      </div>

      <div>
        <label className="label" htmlFor="review-comment">
          رأيك في الشغل
        </label>
        <textarea
          id="review-comment"
          name="comment"
          className="input min-h-24 resize-y"
          placeholder="اشتغل معاه في… وكانت التجربة…"
          required
        />
      </div>

      {state.error ? (
        <p className="rounded-xl bg-clay/10 px-3 py-2 text-sm font-medium text-clay">{state.error}</p>
      ) : null}

      <button type="submit" disabled={pending} className="btn btn-primary w-full disabled:opacity-70">
        <Icon name="star" className="size-4" filled />
        {pending ? "جاري النشر..." : "انشر التقييم"}
      </button>
    </form>
  );
}
