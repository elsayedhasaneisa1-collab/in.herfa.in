"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction, type AuthState } from "@/app/actions/auth";
import { Icon } from "@/components/icons";

export default function LoginPage() {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(loginAction, {});

  return (
    <section className="shell py-16">
      <div className="mx-auto grid max-w-4xl overflow-hidden rounded-[2rem] border border-ink/10 bg-[#fffdf8] shadow-soft lg:grid-cols-2">
        <div className="relative hidden overflow-hidden bg-ink p-10 text-sand lg:block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/gallery/work-2.jpg"
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-40"
          />
          <div className="relative">
            <h2 className="text-3xl">أهلاً بعودتك 👋</h2>
            <p className="mt-3 leading-8 text-sand/75">
              سواء كنت عميل بتتابع طلباتك وعروض الأسعار، أو حرفي بتدير شغلك وبطاقتك وفريقك.
            </p>
            <ul className="mt-8 space-y-3 text-sm">
              {[
                "بوابة العميل: الطلبات، العروض، المفضلة",
                "لوحة الحرفي: عروض الأسعار، التوفر، البطاقة PNG",
                "فريق العمل بصلاحيات مرنة",
                "نظام إشعارات وتقييمات موثّقة",
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <Icon name="check" className="size-4 text-clay-2" strokeWidth={2.4} />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="p-8 sm:p-10">
          <span className="eyebrow">تسجيل الدخول</span>
          <h1 className="mt-3 text-3xl">ادخل على حسابك</h1>
          <p className="mt-2 text-sm text-ink-3">عميل، حرفي، أو إدارة المنصة.</p>

          <form action={formAction} className="mt-7 space-y-4">
            <div>
              <label className="label" htmlFor="email">
                الإيميل
              </label>
              <input
                id="email"
                name="email"
                type="email"
                className="input"
                placeholder="you@example.com"
                dir="ltr"
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="password">
                كلمة السر
              </label>
              <input
                id="password"
                name="password"
                type="password"
                className="input"
                placeholder="••••••••"
                dir="ltr"
                required
              />
            </div>

            {state.error ? (
              <p className="rounded-xl bg-clay/10 px-3 py-2 text-sm font-medium text-clay">
                {state.error}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={pending}
              className="btn btn-primary w-full disabled:opacity-70"
            >
              <Icon name="lock" className="size-4" />
              {pending ? "جاري الدخول..." : "دخول"}
            </button>
          </form>

          <div className="mt-6 rounded-2xl border border-ink/10 bg-sand-2 p-4 text-xs leading-6 text-ink-2">
            <p className="font-semibold text-ink">حسابات تجريبية للاختبار</p>
            <p className="mt-1" dir="ltr">
              admin@hirfa.eg · hirfa1234 <span className="text-ink-3">(إدارة)</span>
            </p>
            <p className="mt-1" dir="ltr">
              amir-fathy@hirfa.eg · hirfa1234 <span className="text-ink-3">(حرفي)</span>
            </p>
            <p className="mt-1" dir="ltr">
              sara@hirfa.eg · hirfa1234 <span className="text-ink-3">(عميل)</span>
            </p>
          </div>

          <p className="mt-6 text-center text-sm text-ink-3">
            حساب جديد؟{" "}
            <Link href="/register" className="font-semibold text-ink hover:underline">
              حساب عميل
            </Link>{" "}
            ·{" "}
            <Link href="/join" className="font-semibold text-clay hover:underline">
              انضم كحرفي
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
