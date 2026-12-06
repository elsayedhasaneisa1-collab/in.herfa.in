import Link from "next/link";
import { LoginForm } from "@/components/login-form";

import { Icon } from "@/components/icons";
import { cookies } from "next/headers";
import { getCurrentUser, SESSION_COOKIE, sessionLookupFailed } from "@/lib/auth";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const next = (await searchParams).next || "";
  // A leftover cookie without a live session = this device was signed out
  // (one session per account: the account was opened on another device) or it expired.
  const hadSession = Boolean((await cookies()).get(SESSION_COOKIE)?.value);
  const signedOutElsewhere = hadSession && !(await getCurrentUser()) && !sessionLookupFailed();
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
              سواء كنت عميل بتتابع طلباتك وعروض الأسعار، أو حرفي بتدير شغلك
              وبطاقتك وفريقك.
            </p>
            <ul className="mt-8 space-y-3 text-sm">
              {[
                "بوابة العميل: الطلبات، العروض، المفضلة",
                "لوحة الحرفي: عروض الأسعار، التوفر، البطاقة PNG",
                "فريق العمل بصلاحيات مرنة",
                "نظام إشعارات وتقييمات موثّقة",
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <Icon
                    name="check"
                    className="size-4 text-clay-2"
                    strokeWidth={2.4}
                  />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="p-8 sm:p-10">
          <span className="eyebrow">تسجيل الدخول</span>
          <h1 className="mt-3 text-3xl">ادخل على حسابك</h1>
          <p className="mt-2 text-sm text-ink-3">
            عميل، حرفي، أو إدارة المنصة.
          </p>

          {signedOutElsewhere ? (
            <p
              role="status"
              className="mt-4 flex items-start gap-2 rounded-xl border border-gold/40 bg-gold/10 px-3 py-2.5 text-xs leading-6 text-[#8a6412]"
            >
              <Icon name="shield" className="mt-0.5 size-4 shrink-0" />
              تم تسجيل خروجك من الجهاز ده لأن الحساب اتفتح من جهاز تاني (مسموح بجلسة واحدة لكل حساب)، أو الجلسة انتهت. سجّل دخولك تاني.
            </p>
          ) : null}

          <LoginForm next={next} />

          <p className="mt-4 text-center text-sm">
            <Link
              href="/forgot-password"
              className="font-semibold text-ink-2 hover:text-clay hover:underline"
            >
              نسيت كلمة السر؟
            </Link>
          </p>

          <p className="mt-4 text-center text-sm">
            <Link className="text-clay underline" href="/join-team">
              معاك كود دعوة للفريق؟
            </Link>
          </p>
          <p className="mt-6 text-center text-sm text-ink-3">
            حساب جديد؟{" "}
            <Link
              href="/register"
              className="font-semibold text-ink hover:underline"
            >
              حساب عميل
            </Link>{" "}
            ·{" "}
            <Link
              href="/join"
              className="font-semibold text-clay hover:underline"
            >
              انضم كحرفي
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
