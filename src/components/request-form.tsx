"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { submitServiceRequest, type PublicState } from "@/app/actions/public";
import { Icon } from "@/components/icons";
import { ImageUploader } from "@/components/image-uploader";

export function RequestForm({
  specialties,
  locations,
  defaultName = "",
  defaultPhone = "",
  defaultCity = "",
  defaultCraft = "",
  defaultBudgetMin = "",
  defaultBudgetMax = "",
  defaultUrgent = false,
}: {
  specialties: Array<{ name: string }>;
  locations: Array<{ governorate: string; areas: string[] }>;
  defaultName?: string;
  defaultPhone?: string;
  defaultCity?: string;
  defaultCraft?: string;
  defaultBudgetMin?: string;
  defaultBudgetMax?: string;
  defaultUrgent?: boolean;
}) {
  const [state, formAction, pending] = useActionState<PublicState, FormData>(
    submitServiceRequest,
    {},
  );
  const [city, setCity] = useState(defaultCity);
  const areas = locations.find((l) => l.governorate === city)?.areas ?? [];

  if (state.ok) {
    return (
      <div className="rounded-3xl border-2 border-olive/30 bg-olive/10 p-8 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-olive text-sand">
          <Icon name="check" className="size-7" strokeWidth={2.5} />
        </span>
        <h3 className="mt-4 text-2xl">تم نشر طلبك بنجاح!</h3>
        {state.trackingCode ? (
          <p className="mt-2 inline-block rounded-full bg-sand px-4 py-1.5 text-sm font-bold text-ink">
            كود المتابعة: <span dir="ltr">{state.trackingCode}</span>
          </p>
        ) : null}
        <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-ink-2">
          بعتنا إشعار للحرفيين المناسبين في نفس التخصص والمحافظة، وهتبدأ توصلك عروض الأسعار قريب.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/track" className="btn btn-primary text-sm">
            متابعة الطلب والعروض
          </Link>
          <Link href="/account" className="btn btn-outline text-sm">
            حسابي
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="rq-name">
            اسمك
          </label>
          <input
            id="rq-name"
            name="customerName"
            defaultValue={defaultName}
            className="input"
            placeholder="أحمد علي"
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="rq-phone">
            رقم الموبايل / الواتساب
          </label>
          <input
            id="rq-phone"
            name="customerPhone"
            defaultValue={defaultPhone}
            className="input"
            placeholder="010xxxxxxxx"
            dir="ltr"
            required
          />
        </div>
      </div>

      <div>
        <label className="label" htmlFor="rq-title">
          عنوان الطلب باختصار
        </label>
        <input
          id="rq-title"
          name="title"
          className="input"
          placeholder="مثال: تركيب وتأسيس سباكة حمام أو صيانة تكييف"
          required
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="rq-craft">
            التخصص المطلوب
          </label>
          <select id="rq-craft" name="craft" className="input" required defaultValue={defaultCraft}>
            <option value="">اختار التخصص</option>
            {specialties.map((s) => (
              <option key={s.name} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="label" htmlFor="rq-city">
            المحافظة
          </label>
          <select
            id="rq-city"
            name="city"
            className="input"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            required
          >
            <option value="">اختار المحافظة</option>
            {locations.map((l) => (
              <option key={l.governorate} value={l.governorate}>
                {l.governorate}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="label" htmlFor="rq-area">
            المنطقة
          </label>
          {Array.isArray(areas) && areas.length ? (
            <select id="rq-area" name="area" className="input" defaultValue="">
              <option value="">اختار المنطقة</option>
              {areas.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          ) : (
            <input id="rq-area" name="area" className="input" placeholder="الحي أو الشارع" />
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="rq-bmin">
            الميزانية من (ج.م)
          </label>
          <input id="rq-bmin" name="budgetMin" type="number" min={0} className="input" placeholder="500" defaultValue={defaultBudgetMin} />
        </div>
        <div>
          <label className="label" htmlFor="rq-bmax">
            إلى (ج.م)
          </label>
          <input id="rq-bmax" name="budgetMax" type="number" min={0} className="input" placeholder="2000" defaultValue={defaultBudgetMax} />
        </div>
        <div>
          <label className="label" htmlFor="rq-date">
            الموعد المطلوب
          </label>
          <input id="rq-date" name="preferredDate" className="input" placeholder="بكرة / خلال الأسبوع" />
        </div>
      </div>

      <div>
        <label className="label" htmlFor="rq-desc">
          وصف المشكلة بالتفصيل
        </label>
        <textarea
          id="rq-desc"
          name="description"
          className="input min-h-28 resize-y"
          placeholder="اشرح تفاصيل الشغل أو المشكلة عشان الحرفي يبعتلك عرض سعر دقيق…"
        />
      </div>

      <ImageUploader name="attachments" maxFiles={3} label="صور المشكلة (تساعد الحرفي يحدد السعر بدقة)" />

      <div className="grid gap-3 rounded-2xl border border-ink/10 bg-sand-2 p-4 sm:grid-cols-2">
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="isUrgent" defaultChecked={defaultUrgent} className="mt-1 size-4 accent-clay" />
          <span>
            <span className="block font-semibold">⚡ اطلب حرفي الآن (عاجل)</span>
            <span className="text-xs text-ink-3">إشعار فوري للحرفيين المتاحين الآن في منطقتك</span>
          </span>
        </label>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="isGroup" className="mt-1 size-4 accent-clay" />
          <span>
            <span className="block font-semibold">طلب جماعي</span>
            <span className="text-xs text-ink-3">أكتر من وحدة في نفس المبنى — عرض سعر مخفض للمجموعة</span>
            <input name="groupCount" type="number" min={2} max={50} defaultValue={2} className="input mt-2" aria-label="عدد الوحدات" />
          </span>
        </label>
      </div>

      {state.error ? (
        <p className="rounded-xl bg-clay/10 px-4 py-2.5 text-sm font-medium text-clay">{state.error}</p>
      ) : null}

      <button type="submit" disabled={pending} className="btn btn-clay w-full disabled:opacity-70">
        <Icon name="send" className="size-4" />
        {pending ? "جاري نشر الطلب..." : "انشر الطلب واستقبل عروض الأسعار"}
      </button>
    </form>
  );
}
