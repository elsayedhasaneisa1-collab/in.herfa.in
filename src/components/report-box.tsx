"use client";

import { useActionState, useState } from "react";
import { submitReportAction, type PublicState } from "@/app/actions/public";
import { Icon } from "@/components/icons";
import { REPORT_REASONS } from "@/lib/design";

export function ReportBox({
  targetType,
  targetId,
  craftsmanId,
  label = "إبلاغ عن مخالفة",
}: {
  targetType: "craftsman" | "review" | "request";
  targetId: number;
  craftsmanId?: number;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState<PublicState, FormData>(submitReportAction, {});

  if (state.ok) {
    return (
      <div className="rounded-2xl border border-olive/30 bg-olive/10 p-4 text-xs text-olive">
        تم استلام بلاغك بنجاح، وهيتم مراجعته من فريق الإشراف لحماية المنصة من الحسابات الوهمية.
      </div>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-3 transition-colors hover:text-clay"
      >
        <Icon name="flag" className="size-3.5" />
        {label}
      </button>

      {open ? (
        <form action={formAction} className="mt-3 space-y-3 rounded-2xl border border-ink/15 bg-sand-2 p-4">
          <input type="hidden" name="targetType" value={targetType} />
          <input type="hidden" name="targetId" value={targetId} />
          {craftsmanId ? <input type="hidden" name="craftsmanId" value={craftsmanId} /> : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="rep-name">
                اسمك
              </label>
              <input id="rep-name" name="reporterName" className="input" required />
            </div>
            <div>
              <label className="label" htmlFor="rep-phone">
                موبايلك (للمتابعة)
              </label>
              <input id="rep-phone" name="reporterPhone" className="input" dir="ltr" />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="rep-reason">
              سبب البلاغ
            </label>
            <select id="rep-reason" name="reason" className="input" required defaultValue="">
              <option value="">اختار السبب</option>
              {REPORT_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label" htmlFor="rep-details">
              تفاصيل إضافية
            </label>
            <textarea
              id="rep-details"
              name="details"
              className="input min-h-20"
              placeholder="احكيلنا المشكلة باختصار…"
            />
          </div>

          {state.error ? <p className="text-xs font-semibold text-clay">{state.error}</p> : null}

          <div className="flex gap-2">
            <button type="submit" disabled={pending} className="btn btn-primary px-4 py-2 text-xs">
              {pending ? "جاري الإرسال..." : "إرسال البلاغ"}
            </button>
            <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost px-3 py-2 text-xs">
              إلغاء
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
