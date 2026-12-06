"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { requirePermission } from "@/lib/guard";
import { rateLimit } from "@/lib/rate-limit";
import { clientIpFromHeaders } from "@/lib/security";
import { logSecurityEvent } from "@/lib/audit";
import { reinstateAccount, TAMPER_STRIKE_LIMIT, TAMPER_WINDOW_MINUTES } from "@/lib/tamper";

/**
 * Bring a suspended account back. Reachable only with `users.manage` (the owner grants it),
 * rate-limited, audited, and the account holder is notified.
 */
export type ReinstateState = { error?: string; ok?: string };

export async function reinstateAccountAction(
  _prev: ReinstateState,
  formData: FormData,
): Promise<ReinstateState> {
  const access = await requirePermission("users.manage");
  const ip = clientIpFromHeaders(await headers());
  if (!rateLimit(`reinstate:${access.user.id}:${ip}`, 10, 60_000)) {
    await logSecurityEvent({
      type: "ratelimit",
      severity: "warning",
      userId: access.user.id,
      path: "/action:users.manage",
      message: "reinstate rate limit",
      ip,
    });
    return { error: "محاولات كتير في دقيقة — استنى شوية." };
  }

  const userId = Number(formData.get("userId"));
  if (!Number.isInteger(userId) || userId <= 0) return { error: "الحساب المطلوب غير صحيح." };

  const done = await reinstateAccount(access.user.id, access.role, userId);
  revalidatePath("/dashboard/security");
  revalidatePath("/dashboard/users");
  return done
    ? { ok: "تم إعادة تفعيل الحساب وإبلاغ صاحبه." }
    : { error: "الحساب مش موقوف حالياً." };
}

/** The policy in one place so the dashboard and the docs can never drift apart. */
export const TAMPER_POLICY = {
  strikes: TAMPER_STRIKE_LIMIT,
  windowMinutes: TAMPER_WINDOW_MINUTES,
};
