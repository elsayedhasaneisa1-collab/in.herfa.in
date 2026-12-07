"use server";

import { and, eq } from "drizzle-orm";
import { SITE_URL } from "@/lib/site-url";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { db } from "@/db";
import { staff, users } from "@/db/schema";
import {
  confirmPassword,
  consumePasswordReset,
  createPasswordReset,
  currentSessionToken,
  getCurrentUser,
  hashPassword,
  isValidEmail,
  normalizeEmail,
  passwordProblem,
  revokeAllSessions,
  verifyPassword, forgetUserSessions } from "@/lib/auth";
import { getAccess, requireOwner, requirePermission } from "@/lib/guard";
import { logAdminAction, logSecurityEvent } from "@/lib/audit";
import { rateLimit } from "@/lib/rate-limit";
import { clientIpFromHeaders } from "@/lib/security";
import {
  approvePayment,
  deletePaymentMethod,
  rejectPayment,
  savePaymentMethod,
  submitPayment,
} from "@/lib/payments";
import { MODERATOR_DEFAULT_PERMISSIONS, sanitizeGrantedPermissions } from "@/lib/permissions";

export type ActionState = { error?: string; success?: string; pendingId?: number };

const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

async function ip() {
  return clientIpFromHeaders(await headers());
}

/* ------------------------------ checkout -------------------------------- */

export async function submitPaymentAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "لازم تسجّل الدخول الأول." };
  if (user.role !== "craftsman") return { error: "الاشتراكات متاحة لحسابات الحرفيين." };
  await requirePermission("subscription.manage");
  const address = await ip();
  if (!rateLimit(`pay-submit:${user.id}:${address}`, 5, 10 * 60_000)) {
    return { error: "محاولات كتير. حاول بعد شوية." };
  }

  const result = await submitPayment({
    userId: user.id,
    planSlug: str(formData, "plan"),
    methodId: Number(str(formData, "methodId")) || 0,
    reference: str(formData, "reference"),
    transferDate: str(formData, "transferDate"),
    receiptDataUrl: String(formData.get("receipt") ?? ""),
    idempotencyKey: str(formData, "idempotencyKey"),
      discountCode: String(formData.get("discountCode") ?? "").trim().slice(0, 24),
});

  if (!result.ok) {
    return { error: result.error, pendingId: "pendingId" in result ? result.pendingId : undefined };
  }
  revalidatePath("/dashboard/subscription");
  return { success: "تم استلام طلب الدفع وجارٍ مراجعته." };
}

/* --------------------------- owner: review ------------------------------ */

export async function approvePaymentAction(formData: FormData) {
  const { user } = await requirePermission("payments.manage");
  const id = Number(str(formData, "id"));
  if (!Number.isInteger(id) || id <= 0) return;
  const result = await approvePayment(id, user.id, str(formData, "note"));
  // plan change affects public ranking / featured placement
  if (result.ok) revalidateTag("directory", { expire: 0 });
  await logSecurityEvent({
    type: "payment.review",
    severity: result.ok ? "info" : "warning",
    userId: user.id,
    path: "/dashboard/payments",
    message: result.ok ? "approved" : result.error,
    meta: { paymentId: id },
  });
  revalidatePath("/dashboard/payments");
  revalidatePath("/dashboard/plans");
  revalidatePath("/pricing");
}

export async function rejectPaymentAction(formData: FormData) {
  const { user } = await requirePermission("payments.manage");
  const id = Number(str(formData, "id"));
  if (!Number.isInteger(id) || id <= 0) return;
  await rejectPayment(id, user.id, str(formData, "reason"), false);
  revalidatePath("/dashboard/payments");
}

export async function requestReuploadAction(formData: FormData) {
  const { user } = await requirePermission("payments.manage");
  const id = Number(str(formData, "id"));
  if (!Number.isInteger(id) || id <= 0) return;
  await rejectPayment(id, user.id, str(formData, "reason") || "الإيصال غير واضح", true);
  revalidatePath("/dashboard/payments");
}

/* -------------------- owner: wallets / payment methods ------------------ */

export async function savePaymentMethodAction(formData: FormData) {
  const { user } = await requireOwner();
  const id = Number(str(formData, "id")) || undefined;
  const result = await savePaymentMethod({
    id,
    provider: str(formData, "provider"),
    accountName: str(formData, "accountName"),
    walletNumber: str(formData, "walletNumber"),
    instructions: str(formData, "instructions"),
    active: formData.get("active") === "true",
    sortOrder: Number(str(formData, "sortOrder")) || 0,
  });
  if (result.ok) {
    await logAdminAction({
      actorId: user.id,
      actorRole: "owner",
      action: id ? "payment_method.update" : "payment_method.create",
      targetType: "payment_method",
      targetId: result.id,
    });
  }
  revalidatePath("/dashboard/payment-methods");
  revalidatePath("/checkout");
}

export async function togglePaymentMethodAction(formData: FormData) {
  const { user } = await requireOwner();
  const id = Number(str(formData, "id"));
  if (!Number.isInteger(id) || id <= 0) return;
  const { paymentMethods } = await import("@/db/schema");
  const [row] = await db.select().from(paymentMethods).where(eq(paymentMethods.id, id)).limit(1);
  if (!row) return;
  await db
    .update(paymentMethods)
    .set({ active: !row.active, updatedAt: new Date() })
    .where(eq(paymentMethods.id, id));
  await logAdminAction({
    actorId: user.id,
    actorRole: "owner",
    action: row.active ? "payment_method.disable" : "payment_method.enable",
    targetType: "payment_method",
    targetId: id,
  });
  revalidatePath("/dashboard/payment-methods");
  revalidatePath("/checkout");
}

export async function deletePaymentMethodAction(formData: FormData) {
  const { user } = await requireOwner();
  const id = Number(str(formData, "id"));
  if (!Number.isInteger(id) || id <= 0) return;
  await deletePaymentMethod(id);
  await logAdminAction({
    actorId: user.id,
    actorRole: "owner",
    action: "payment_method.delete",
    targetType: "payment_method",
    targetId: id,
  });
  revalidatePath("/dashboard/payment-methods");
  revalidatePath("/checkout");
}

/* ------------------------------ sessions -------------------------------- */

export async function revokeOtherSessionsAction() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  await revokeAllSessions(user.id, true);
  await logSecurityEvent({
    type: "admin.action",
    userId: user.id,
    path: "/dashboard/security",
    message: "sessions revoked (others)",
  });
  revalidatePath("/dashboard/security");
}

export async function logoutEverywhereAction() {
  const user = await getCurrentUser();
  if (user) {
    await revokeAllSessions(user.id, false);
    await logSecurityEvent({ type: "auth.success", userId: user.id, message: "logout everywhere" });
  }
  const jar = await import("next/headers").then((m) => m.cookies());
  (await jar).delete("hirfa_session");
  redirect("/login");
}

export async function changePasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "لازم تسجّل الدخول الأول." };
  const address = await ip();
  if (!rateLimit(`pwd:${user.id}:${address}`, 5, 15 * 60_000)) {
    return { error: "محاولات كتير. حاول بعد شوية." };
  }
  const current = String(formData.get("currentPassword") ?? "");
  const next = String(formData.get("newPassword") ?? "");
  const confirm = String(formData.get("confirmPassword") ?? "");
  if (!(await confirmPassword(current))) return { error: "كلمة السر الحالية غير صحيحة." };
  const problem = passwordProblem(next);
  if (problem) return { error: problem };
  if (next !== confirm) return { error: "كلمتا السر غير متطابقتين." };
  await db.update(users).set({ passwordHash: hashPassword(next) }).where(eq(users.id, user.id));
  await revokeAllSessions(user.id, true);
  await logSecurityEvent({
    type: "password.reset",
    userId: user.id,
    path: "/dashboard/security",
    message: "password changed by user",
  });
  return { success: "تم تغيير كلمة السر وتسجيل الخروج من الأجهزة الأخرى." };
}

/* --------------------------- password recovery -------------------------- */

async function sendResetEmail(email: string, token: string) {
  const key = process.env.RESEND_API_KEY;
  const site = SITE_URL;
  if (!key) return;
  const link = `${site.replace(/\/$/, "")}/reset-password?token=${token}`;
  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.RESET_FROM_EMAIL ?? "حِرفتي <onboarding@resend.dev>",
        to: [email],
        subject: "إعادة تعيين كلمة السر",
        html: `<div dir="rtl" style="font-family:sans-serif"><p>لإعادة تعيين كلمة السر اضغط الرابط التالي (صالح 30 دقيقة):</p><p><a href="${link}">${link}</a></p><p>لو مش أنت اللي طلبت ده، تجاهل الرسالة.</p></div>`,
      }),
    });
  } catch {
    /* provider failures are never exposed to the user */
  }
}

export async function requestPasswordResetAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const email = normalizeEmail(str(formData, "email"));
  const address = await ip();
  if (!rateLimit(`forgot:${address}`, 5, 15 * 60_000)) {
    return { success: "لو الإيميل مسجّل، هتوصلك رسالة خلال دقائق." };
  }
  if (isValidEmail(email)) {
    const [user] = await db
      .select({ id: users.id, status: users.status })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    if (user && user.status === "active") {
      const token = await createPasswordReset(user.id);
      await sendResetEmail(email, token);
      await logSecurityEvent({
        type: "password.reset",
        userId: user.id,
        path: "/forgot-password",
        message: "reset requested",
      });
    }
  }
  // Always the same answer — never reveals whether an email exists.
  return { success: "لو الإيميل مسجّل، هتوصلك رسالة خلال دقائق." };
}

export async function resetPasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const token = str(formData, "token");
  const next = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirmPassword") ?? "");
  const problem = passwordProblem(next);
  if (problem) return { error: problem };
  if (next !== confirm) return { error: "كلمتا السر غير متطابقتين." };
  const userId = await consumePasswordReset(token);
  if (!userId) return { error: "الرابط غير صالح أو انتهت صلاحيته." };
  await db.update(users).set({ passwordHash: hashPassword(next) }).where(eq(users.id, userId));
  await revokeAllSessions(userId, false);
  await logSecurityEvent({
    type: "password.reset",
    userId,
    path: "/reset-password",
    message: "password reset completed",
  });
  return { success: "تم تحديث كلمة السر. تقدر تسجّل الدخول الآن." };
}

/* ------------------------- owner: platform admins ----------------------- */

export async function saveAdminAction(formData: FormData) {
  const owner = await requireOwner();
  const email = normalizeEmail(str(formData, "email"));
  const name = str(formData, "name");
  const role = str(formData, "role") === "moderator" ? "moderator" : "admin";
  const password = String(formData.get("password") ?? "");
  const submittedPermissions = sanitizeGrantedPermissions(
    role,
    formData.getAll("permissions").map((p) => String(p)),
  );
  const permissions =
    submittedPermissions.length || role !== "moderator" ? submittedPermissions : MODERATOR_DEFAULT_PERMISSIONS;

  if (!name || !isValidEmail(email)) return;

  const [existingUser] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (existingUser) {
    if (existingUser.role === "owner" || existingUser.role === "admin" || existingUser.role === "moderator") {
      // update permissions for an existing staff member
      const [row] = await db.select().from(staff).where(eq(staff.userId, existingUser.id)).limit(1);
      if (row) {
        await db
          .update(staff)
          .set({ role, permissions })
          .where(eq(staff.id, row.id));
      } else {
        await db.insert(staff).values({
          ownerId: owner.user.id,
          userId: existingUser.id,
          name: existingUser.name,
          email: existingUser.email,
          role,
          permissions,
        });
      }
      await logAdminAction({
        actorId: owner.user.id,
        actorRole: "owner",
        action: "admin.permissions_update",
        targetType: "user",
        targetId: existingUser.id,
        meta: { role, permissions },
      });
      revalidatePath("/dashboard/team");
      return;
    }
    return;
  }

  const problem = passwordProblem(password);
  if (problem) return;

  const [created] = await db
    .insert(users)
    .values({
      name,
      email,
      passwordHash: hashPassword(password),
      role,
      status: "active",
    })
    .returning({ id: users.id });

  await db.insert(staff).values({
    ownerId: owner.user.id,
    userId: created.id,
    name,
    email,
    role,
    permissions,
  });
  await logAdminAction({
    actorId: owner.user.id,
    actorRole: "owner",
    action: "admin.create",
    targetType: "user",
    targetId: created.id,
    meta: { role, permissions },
  });
  revalidatePath("/dashboard/team");
}

export async function removeAdminAction(formData: FormData) {
  const owner = await requireOwner();
  const userId = Number(str(formData, "userId"));
  if (!Number.isInteger(userId) || userId <= 0) return;
  if (userId === owner.user.id) return;
  const [row] = await db.select().from(staff).where(eq(staff.userId, userId)).limit(1);
  if (!row) return;
  await db.delete(staff).where(eq(staff.id, row.id));
  await db.update(users).set({ status: "banned" }).where(and(eq(users.id, userId), eq(users.role, "staff")));
  forgetUserSessions(userId);
  await logAdminAction({
    actorId: owner.user.id,
    actorRole: "owner",
    action: "admin.remove",
    targetType: "user",
    targetId: userId,
  });
  revalidatePath("/dashboard/team");
}

/* --------------------------- misc security ----------------------------- */

export async function touchSessionAction() {
  const access = await getAccess();
  if (!access) return;
  const token = await currentSessionToken();
  if (!token) return;
  const { sessions } = await import("@/db/schema");
  await db.update(sessions).set({ lastSeenAt: new Date() }).where(eq(sessions.id, token));
}

export async function verifyOwnerPasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const access = await getAccess();
  if (!access || access.role !== "owner") return { error: "غير متاح." };
  const ok = await confirmPassword(String(formData.get("password") ?? ""));
  if (!ok) return { error: "كلمة السر غير صحيحة." };
  return { success: "تم التحقق." };
}

export async function legacyPasswordCheck(password: string, hash: string) {
  return verifyPassword(password, hash);
}
