"use client";

import { useActionState } from "react";
import {
  requestPasswordResetAction,
  resetPasswordAction,
  type ActionState,
} from "@/app/actions/payments";
import { Icon } from "@/components/icons";

const initial: ActionState = {};

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestPasswordResetAction, initial);
  return (
    <form action={action} className="space-y-4">
      <label className="block">
        <span className="label">الإيميل المسجّل</span>
        <input name="email" type="email" className="input" dir="ltr" autoComplete="email" required />
      </label>
      {state.success ? (
        <p className="rounded-xl bg-olive/10 p-3 text-sm text-olive">{state.success}</p>
      ) : null}
      {state.error ? <p className="text-sm font-semibold text-clay">{state.error}</p> : null}
      <button type="submit" disabled={pending} className="btn btn-primary w-full disabled:opacity-60">
        <Icon name="send" className="size-4" />
        {pending ? "جارٍ الإرسال…" : "إرسال رابط الاستعادة"}
      </button>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(resetPasswordAction, initial);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <label className="block">
        <span className="label">كلمة السر الجديدة</span>
        <input
          name="password"
          type="password"
          className="input"
          dir="ltr"
          autoComplete="new-password"
          minLength={8}
          required
        />
      </label>
      <label className="block">
        <span className="label">تأكيد كلمة السر</span>
        <input
          name="confirmPassword"
          type="password"
          className="input"
          dir="ltr"
          autoComplete="new-password"
          minLength={8}
          required
        />
      </label>
      <p className="text-[11px] text-ink-3">8 حروف على الأقل، وتشمل حروف وأرقام.</p>
      {state.success ? (
        <div className="rounded-xl bg-olive/10 p-3 text-sm text-olive">
          {state.success}{" "}
          <a href="/login" className="font-bold underline">
            تسجيل الدخول
          </a>
        </div>
      ) : null}
      {state.error ? <p className="text-sm font-semibold text-clay">{state.error}</p> : null}
      <button type="submit" disabled={pending} className="btn btn-primary w-full disabled:opacity-60">
        <Icon name="lock" className="size-4" />
        {pending ? "جارٍ الحفظ…" : "حفظ كلمة السر"}
      </button>
    </form>
  );
}
