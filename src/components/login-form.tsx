"use client";

import { useActionState } from "react";
import { loginAction, type AuthState } from "@/app/actions/auth";
import { Icon } from "@/components/icons";

export function LoginForm({ next }: { next: string }) {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(loginAction, {});

  return (
    <form action={formAction} className="mt-7 space-y-4">
      {next ? <input type="hidden" name="next" value={next} /> : null}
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
          autoComplete="email"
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
          autoComplete="current-password"
          required
        />
      </div>

      {state.error ? (
        <p role="alert" className="rounded-xl bg-clay/10 px-3 py-2 text-sm font-medium text-clay">
          {state.error}
        </p>
      ) : null}

      <button type="submit" disabled={pending} className="btn btn-primary w-full disabled:opacity-70">
        <Icon name="lock" className="size-4" />
        {pending ? "جاري الدخول..." : "دخول"}
      </button>
    </form>
  );
}
