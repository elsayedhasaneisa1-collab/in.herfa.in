"use client";

import { useActionState } from "react";
import { changePasswordAction, type ActionState } from "@/app/actions/payments";
import { Icon } from "@/components/icons";

const initial: ActionState = {};

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, initial);
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-3">
      <label>
        <span className="label">كلمة السر الحالية</span>
        <input name="currentPassword" type="password" className="input" dir="ltr" autoComplete="current-password" required />
      </label>
      <label>
        <span className="label">كلمة السر الجديدة</span>
        <input name="newPassword" type="password" className="input" dir="ltr" autoComplete="new-password" minLength={8} required />
      </label>
      <label>
        <span className="label">تأكيد كلمة السر</span>
        <input name="confirmPassword" type="password" className="input" dir="ltr" autoComplete="new-password" minLength={8} required />
      </label>
      <div className="sm:col-span-3 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className="btn btn-primary disabled:opacity-60">
          <Icon name="lock" className="size-4" />
          {pending ? "جارٍ الحفظ…" : "تغيير كلمة السر"}
        </button>
        {state.error ? <p className="text-sm font-semibold text-clay">{state.error}</p> : null}
        {state.success ? <p className="text-sm font-semibold text-olive">{state.success}</p> : null}
      </div>
    </form>
  );
}
