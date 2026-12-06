"use client";

import Link from "next/link";
import { useActionState } from "react";
import { customerRegisterAction, type AuthState } from "@/app/actions/auth";
import { Icon } from "@/components/icons";
import { CITIES } from "@/lib/design";

export default function CustomerRegisterPage() {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(
    customerRegisterAction,
    {},
  );

  return (
    <section className="shell py-14">
      <div className="mx-auto max-w-xl">
        <div className="card p-8 sm:p-10">
          <span className="eyebrow">حساب عميل</span>
          <h1 className="mt-3 text-3xl">افتح حساب عميل مجاناً</h1>
          <p className="mt-2 text-sm text-ink-3">
            تابع طلباتك، استقبل إشعارات عروض الأسعار، احفظ الحرفيين المفضلين، وقيّم بعد انتهاء
            الخدمة.
          </p>

          <form action={formAction} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="c-name">
                  الاسم
                </label>
                <input id="c-name" name="name" className="input" placeholder="سارة محمود" required />
              </div>
              <div>
                <label className="label" htmlFor="c-phone">
                  رقم الموبايل
                </label>
                <input
                  id="c-phone"
                  name="phone"
                  className="input"
                  placeholder="010xxxxxxxx"
                  dir="ltr"
                  required
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="c-city">
                  المحافظة
                </label>
                <select id="c-city" name="city" className="input" defaultValue="القاهرة">
                  {CITIES.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="c-area">
                  المنطقة
                </label>
                <input id="c-area" name="area" className="input" placeholder="مدينة نصر" />
              </div>
            </div>

            <div>
              <label className="label" htmlFor="c-email">
                الإيميل
              </label>
              <input
                id="c-email"
                name="email"
                type="email"
                className="input"
                placeholder="you@example.com"
                dir="ltr"
                required
              />
            </div>

            <div>
              <label className="label" htmlFor="c-pass">
                كلمة السر
              </label>
              <input
                id="c-pass"
                name="password"
                type="password"
                className="input"
                placeholder="8 أحرف على الأقل (حروف وأرقام)"
                dir="ltr"
                required
              />
            </div>

            {state.error ? (
              <p className="rounded-xl bg-clay/10 px-3 py-2 text-sm font-medium text-clay">
                {state.error}
              </p>
            ) : null}

            <button type="submit" disabled={pending} className="btn btn-clay w-full">
              <Icon name="check" className="size-4" strokeWidth={2.4} />
              {pending ? "جاري التسجيل..." : "إنشاء الحساب"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-ink-3">
            عندك حساب؟{" "}
            <Link href="/login" className="font-semibold text-clay hover:underline">
              دخول
            </Link>{" "}
            · صاحب حرفة؟{" "}
            <Link href="/join" className="font-semibold text-ink hover:underline">
              انضم كحرفي
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
