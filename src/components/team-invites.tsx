"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { Copy, KeyRound, ShieldCheck } from "lucide-react";
import {
  generateTeamInviteAction,
  revokeTeamInviteAction,
  type InviteState,
} from "@/app/actions/dashboard";
import { DELEGABLE_WORKSPACE_KEYS, PERMISSION_LABELS } from "@/lib/permissions";

type Row = {
  id: number;
  label: string;
  status: string;
  permissions: string[];
  expired: boolean;
};
export function InvitePanel({
  rows,
  workspace = false,
}: {
  rows: Row[];
  workspace?: boolean;
}) {
  const [state, action, pending] = useActionState<InviteState, FormData>(
    generateTeamInviteAction,
    {},
  );
  const [copied, setCopied] = useState(false);
  return (
    <section className="card space-y-5 p-5 sm:p-7">
      <h2 className="flex items-center gap-2 text-2xl">
        <KeyRound className="size-6 text-clay" />
        أكواد انضمام الفريق
      </h2>
      <p className="text-sm leading-7 text-ink-2">
        حدّد صلاحيات العضو وابعث له كود دعوة. صالح لمرة واحدة لمدة ٧ أيام، وتقدر
        تلغيه قبل استخدامه.
      </p>
      <form action={action} className="space-y-4">
        <label className="block">
          <span className="label">وصف الدعوة</span>
          <input
            className="input"
            name="label"
            maxLength={80}
            required
            placeholder="مثلاً: فريق مراجعة الحسابات"
          />
        </label>
        <fieldset>
          <legend className="label">الصلاحيات الممنوحة</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {(workspace
              ? DELEGABLE_WORKSPACE_KEYS
              : [
                  "accounts.activate",
                  "craftsmen.manage",
                  "reviews.moderate",
                  "reports.manage",
                  "requests.manage",
                  "users.manage",
                  "verifications.manage",
                  "security.view",
                  "payments.manage",
                ]
            ).map((p, i) => (
              <label key={p} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  name="permissions"
                  value={p}
                  defaultChecked={i === 0}
                  className="size-4 accent-clay"
                />
                {PERMISSION_LABELS[p]}
              </label>
            ))}
          </div>
        </fieldset>
        <button type="submit" className="btn btn-clay" disabled={pending}>
          <KeyRound size={16} />
          {pending ? "جاري الإنشاء…" : "إنشاء كود دعوة"}
        </button>
        {state.error && (
          <p role="alert" className="text-sm text-clay">
            {state.error}
          </p>
        )}
      </form>
      {state.code && (
        <div className="rounded-xl border border-olive/30 bg-olive/10 p-4">
          <b>كود الدعوة جاهز</b>
          <p className="my-2 text-sm">
            انسخه الآن وشاركه بشكل خاص. يظهر الكود الكامل مرة واحدة فقط.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <code dir="ltr" className="select-all text-sm font-bold">
              {state.code}
            </code>
            <button
              type="button"
              className="btn btn-outline px-3 py-1 text-xs"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(state.code!);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2400);
                } catch {
                  setCopied(false);
                }
              }}
            >
              <Copy size={13} />
              {copied ? "تم النسخ" : "نسخ الكود"}
            </button>
            <Link className="text-sm underline" href="/join-team">
              صفحة استخدام الكود
            </Link>
          </div>
        </div>
      )}
      <div className="border-t border-ink/10 pt-4">
        <h3 className="text-base">الدعوات الأخيرة</h3>
        {!rows.length && (
          <p className="mt-2 text-sm text-ink-3">لم يتم إنشاء أي دعوات بعد.</p>
        )}
        {rows.map((row) => {
          const expired = row.expired;
          const active = row.status === "active" && !expired;
          return (
            <div
              key={row.id}
              className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/10 py-3"
            >
              <div>
                <p className="text-sm font-semibold">{row.label}</p>
                <small className="text-ink-3">
                  {row.status === "used"
                    ? "تم الاستخدام"
                    : row.status === "revoked"
                      ? "ملغاة"
                      : expired
                        ? "منتهية"
                        : "متاحة"}{" "}
                  ·{" "}
                  {(Array.isArray(row.permissions) ? row.permissions : []).map((p) => PERMISSION_LABELS[p]).join("، ")}
                </small>
              </div>
              {active && (
                <form action={revokeTeamInviteAction}>
                  <input type="hidden" name="id" value={row.id} />
                  <button className="btn btn-outline px-3 py-1 text-xs">
                    إلغاء الدعوة
                  </button>
                </form>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
