"use client";

import { useActionState } from "react";
import { Icon } from "@/components/icons";
import { reinstateAccountAction } from "@/app/actions/security";
import { timeAgo } from "@/lib/utils";

export type TamperEventRow = {
  id: number;
  path: string;
  message: string;
  severity: string;
  createdAt: string;
  name: string | null;
  email: string | null;
  role: string | null;
};

export type SuspendedRow = { id: number; name: string; email: string; role: string };

const SEVERITY: Record<string, { label: string; cls: string }> = {
  critical: { label: "حرج", cls: "border-clay text-clay bg-clay/10" },
  warning: { label: "تحذير", cls: "border-gold text-[#8a6412] bg-gold/10" },
  info: { label: "معلومة", cls: "border-ink/15 text-ink-2" },
};

/**
 * The owner's anti-tampering watch list: who reached for what they are not allowed to,
 * how many strikes are live, which accounts were auto-suspended, and the one-click
 * reinstatement (permission `users.manage`, audited, rate-limited).
 */
export function TamperPanel({
  events,
  suspended,
  policy,
  canReinstate = false,
}: {
  events: TamperEventRow[];
  suspended: SuspendedRow[];
  policy: { strikes: number; windowMinutes: number };
  /** the owner grants `users.manage`; without it the button is not offered at all */
  canReinstate?: boolean;
}) {
  const [state, formAction, pending] = useActionState<{ error?: string; ok?: string }, FormData>(
    reinstateAccountAction,
    {},
  );

  return (
    <div className="space-y-4">
      <section className="card p-4 sm:p-5">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Icon name="shield" className="size-5 shrink-0 text-clay" />
          سياسة الحماية من التلاعب
        </h2>
        <ul className="mt-3 grid gap-2 text-sm text-ink-2 sm:grid-cols-2">
          <li className="flex items-start gap-2 rounded-xl bg-sand-2 p-3">
            <Icon name="flag" className="mt-0.5 size-4 shrink-0 text-clay" />
            <span>
              <strong className="font-bold text-ink">{policy.strikes} محاولتين</strong> خلال{" "}
              {policy.windowMinutes} دقيقة = إيقاف الحساب تلقائياً + تسجيل خروج من كل الأجهزة.
            </span>
          </li>
          <li className="flex items-start gap-2 rounded-xl bg-sand-2 p-3">
            <Icon name="bell" className="mt-0.5 size-4 shrink-0 text-clay" />
            <span>كل محاولة توصلك فوراً كإشعار (داخل الموقع وPush) — مفيش حاجة بتحصل من غير ما تشوفها.</span>
          </li>
          <li className="flex items-start gap-2 rounded-xl bg-sand-2 p-3">
            <Icon name="ban" className="mt-0.5 size-4 shrink-0 text-clay" />
            <span>الزائر من غير حساب: عنوانه بيتحظر ٣٠ دقيقة بعد محاولتين.</span>
          </li>
          <li className="flex items-start gap-2 rounded-xl bg-sand-2 p-3">
            <Icon name="crown" className="mt-0.5 size-4 shrink-0 text-clay" />
            <span>حسابات الإدارة (مالك/مدير/مشرف) <strong className="font-bold text-ink">ما بتتوقفش تلقائياً</strong> — بتوصلك كحدث حرج تقرر فيه، عشان حد ما يقفلش المنصة على فريقها.</span>
          </li>
        </ul>
      </section>

      <section className="card overflow-hidden">
        <header className="flex items-center justify-between border-b border-ink/10 p-4">
          <h2 className="text-lg font-bold">حسابات موقوفة تلقائياً</h2>
          <span className="chip text-micro">{suspended.length}</span>
        </header>
        {state?.ok || state?.error ? (
          <p
            role="status"
            className={`border-b border-ink/10 px-4 py-3 text-sm ${
              state.ok ? "bg-olive/10 text-olive" : "bg-clay/10 text-clay"
            }`}
          >
            {state.ok ?? state.error}
          </p>
        ) : null}
        <ul className="divide-y divide-ink/10">
          {suspended.map((account) => (
            <li key={account.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="truncate font-semibold">{account.name}</p>
                <p className="truncate text-micro text-ink-3" dir="ltr">
                  {account.email} • {account.role}
                </p>
              </div>
              {canReinstate ? (
                <form action={formAction} className="shrink-0">
                  <input type="hidden" name="userId" value={account.id} />
                  <button type="submit" disabled={pending} className="btn btn-outline px-3 py-2 text-xs">
                    <Icon name="check" className="size-4" />
                    إعادة التفعيل
                  </button>
                </form>
              ) : (
                <span className="chip shrink-0 text-micro">الإيقاف بأمر الإدارة</span>
              )}
            </li>
          ))}
          {!suspended.length ? (
            <li className="p-4 text-sm text-ink-3">مفيش حسابات موقوفة — المنصة سليمة.</li>
          ) : null}
        </ul>
      </section>

      <section className="card overflow-hidden">
        <header className="flex items-center justify-between border-b border-ink/10 p-4">
          <h2 className="text-lg font-bold">آخر محاولات التلاعب</h2>
          <span className="chip text-micro">{events.length}</span>
        </header>
        <ul className="divide-y divide-ink/10">
          {events.map((event) => {
            const tone = SEVERITY[event.severity] ?? SEVERITY.info;
            return (
              <li key={event.id} className="flex flex-wrap items-start justify-between gap-2 p-4 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold [overflow-wrap:anywhere]">{event.message}</p>
                  <p className="text-micro text-ink-3 [overflow-wrap:anywhere]">
                    {event.name ? `${event.name} • ${event.role ?? ""}` : "زائر بدون حساب"} •{" "}
                    <span dir="ltr">{event.path || "—"}</span>
                  </p>
                </div>
                <div className="shrink-0 text-end">
                  <span className={`chip text-micro ${tone.cls}`}>{tone.label}</span>
                  <p className="mt-1 text-micro text-ink-3">{timeAgo(new Date(event.createdAt))}</p>
                </div>
              </li>
            );
          })}
          {!events.length ? (
            <li className="p-4 text-sm text-ink-3">مفيش محاولات مسجّلة في الفترة دي.</li>
          ) : null}
        </ul>
      </section>
    </div>
  );
}
