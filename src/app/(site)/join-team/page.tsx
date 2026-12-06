"use client";
import { useActionState } from "react";
import Link from "next/link";
import { KeyRound, ArrowLeft } from "lucide-react";
import { redeemTeamInviteAction, type AuthState } from "@/app/actions/auth";
export default function JoinTeam() {
  const [state, action, pending] = useActionState<AuthState, FormData>(
    redeemTeamInviteAction,
    {},
  );
  return (
    <section className="shell py-12">
      <div className="card mx-auto max-w-lg space-y-4 p-6 sm:p-9">
        <KeyRound size={30} className="text-clay" />
        <span className="eyebrow">فريق حِرفتي</span>
        <h1 className="text-3xl">انضم بكود الدعوة</h1>
        <p className="text-sm leading-7 text-ink-3">
          استخدم الكود اللي وصلك من المالك، وسجّل حسابك الخاص بصلاحيات الدعوة.
        </p>
        <form action={action} className="space-y-4">
          {[
            {
              name: "code",
              label: "كود الدعوة",
              type: "text",
              hint: "HRF-…",
              dir: "ltr",
              auto: "off",
            },
            {
              name: "name",
              label: "الاسم",
              type: "text",
              hint: "اسمك الكامل",
              dir: "rtl",
              auto: "name",
            },
            {
              name: "email",
              label: "البريد الإلكتروني",
              type: "email",
              hint: "name@example.com",
              dir: "ltr",
              auto: "email",
            },
            {
              name: "password",
              label: "كلمة المرور",
              type: "password",
              hint: "٨ أحرف على الأقل، تشمل حروف وأرقام",
              dir: "ltr",
              auto: "new-password",
            },
          ].map((f) => (
            <label key={f.name} className="block">
              <span className="label">{f.label}</span>
              <input
                className="input"
                name={f.name}
                type={f.type}
                placeholder={f.hint}
                dir={f.dir}
                autoComplete={f.auto}
                required
                maxLength={f.name === "name" ? 80 : 200}
              />
            </label>
          ))}
          {state.error && (
            <p className="text-sm text-clay" role="alert">
              {state.error}
            </p>
          )}
          <button className="btn btn-clay w-full" disabled={pending}>
            {pending ? "جاري الانضمام…" : "إنشاء حساب الفريق"}
            <ArrowLeft size={16} />
          </button>
        </form>
        <Link href="/login" className="block text-center text-sm underline">
          عندي حساب بالفعل
        </Link>
      </div>
    </section>
  );
}
