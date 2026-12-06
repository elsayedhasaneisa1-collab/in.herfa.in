"use client";

import Link from "next/link";
import { useActionState } from "react";
import { submitLead, type PublicState } from "@/app/actions/public";
import { Icon } from "@/components/icons";
import { ImageUploader } from "@/components/image-uploader";

export function LeadForm({
  craftsmanId,
  services,
  source = "profile",
}: {
  craftsmanId: number;
  services: Array<{ id: number; title: string; price: number }>;
  source?: string;
}) {
  const [state, formAction, pending] = useActionState<PublicState, FormData>(submitLead, {});

  if (state.ok) {
    return (
      <div className="rounded-2xl border border-olive/30 bg-olive/10 p-6 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-olive text-sand">
          <Icon name="check" className="size-6" strokeWidth={2.4} />
        </span>
        <p className="mt-3 font-display text-xl">تمام! وصل طلبك</p>
        {state.trackingCode ? (
          <p className="mt-2 text-xs font-bold text-ink">
            كود المتابعة: <span dir="ltr">{state.trackingCode}</span>
          </p>
        ) : null}
        <p className="mt-1 text-sm text-ink-2">
          صاحب الحرفة هيتواصل معاك على الرقم اللي سجّلته. تقدر تتابع طلباتك أو تطلب عروض أسعار
          من أكتر من حرفي.
        </p>
        <Link href="/requests" className="btn btn-outline mt-4 px-4 py-2 text-xs">
          اطلب عروض أسعار من أكتر من حرفي
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="craftsmanId" value={craftsmanId} />
      <input type="hidden" name="source" value={source} />

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="lead-name">
            اسمك
          </label>
          <input id="lead-name" name="name" className="input" placeholder="محمد أحمد" required />
        </div>
        <div>
          <label className="label" htmlFor="lead-phone">
            رقمك
          </label>
          <input
            id="lead-phone"
            name="phone"
            className="input"
            placeholder="010xxxxxxxx"
            inputMode="tel"
            required
            dir="ltr"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="lead-area">
            المنطقة
          </label>
          <input id="lead-area" name="area" className="input" placeholder="مدينة نصر، المعادي…" />
        </div>
        <div>
          <label className="label" htmlFor="lead-date">
            الموعد المناسب
          </label>
          <input id="lead-date" name="preferredDate" className="input" placeholder="بكرة العصر / الويك إند" />
        </div>
      </div>

      {services.length ? (
        <div>
          <label className="label" htmlFor="lead-service">
            الخدمة المطلوبة
          </label>
          <select id="lead-service" name="serviceId" className="input" defaultValue="">
            <option value="">اختار الخدمة</option>
            {services.map((service) => (
              <option key={service.id} value={service.id}>
                {service.title} — {service.price.toLocaleString("ar-EG-u-nu-latn")} ج.م
              </option>
            ))}
          </select>
        </div>
      ) : null}

      <div>
        <label className="label" htmlFor="lead-message">
          وصف المشكلة / تفاصيل الشغل
        </label>
        <textarea
          id="lead-message"
          name="message"
          className="input min-h-24 resize-y"
          placeholder="اوصف المشكلة أو المقاسات المطلوبة…"
        />
      </div>

      <ImageUploader name="attachments" maxFiles={3} label="صور المشكلة (اختياري)" />

      {state.error ? (
        <p className="rounded-xl bg-clay/10 px-3 py-2 text-sm font-medium text-clay">{state.error}</p>
      ) : null}

      <button type="submit" disabled={pending} className="btn btn-clay w-full disabled:opacity-70">
        <Icon name="send" className="size-4" />
        {pending ? "جاري الإرسال..." : "اطلب الخدمة دلوقتي"}
      </button>
      <p className="text-center text-xs text-ink-3">
        بياناتك بتوصل لصاحب الحرفة بس، ومش بتظهر لحد تاني.
      </p>
    </form>
  );
}
