"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { db } from "@/db";
import {
  academyCourses,
  academyLessons,
  academyProgress,
  ambassadorProfiles,
  craftsmanCustomers,
  craftsmen,
  customerInteractions,
  inventoryItems,
  ledgerEntries,
  plans,
  referrals,
  serviceReminders,
  users,
} from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { logAdminAction, logSecurityEvent } from "@/lib/audit";
import { getAccess, requirePermission, workspaceCraftsmanId } from "@/lib/guard";
import { refreshAchievementsFor, referralCode } from "@/lib/growth";
import { clean, cleanPhone, clampInt, FIELD } from "@/lib/limits";
import { notifyPlatformTeam, notifyUser } from "@/lib/notify";
import { rateLimit } from "@/lib/rate-limit";
import { clientIpFromHeaders, sanitizeText } from "@/lib/security";

export type GrowthState = { error?: string; ok?: string };

const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

/** Plan entitlement + ownership in one place. Returns the craftsman id or null. */
async function workspace(entitlement: "crm" | "inventory" | "academy" | null) {
  const user = await getCurrentUser();
  if (!user) return null;
  const craftsmanId = await workspaceCraftsmanId(user.id);
  if (!craftsmanId) return null;
  if (!entitlement) return { user, craftsmanId };
  const [row] = await db
    .select({
      crm: plans.crm,
      inventory: plans.inventory,
      academy: plans.academy,
    })
    .from(craftsmen)
    .leftJoin(plans, eq(plans.id, craftsmen.planId))
    .where(eq(craftsmen.id, craftsmanId))
    .limit(1);
  const allowed = row ? Boolean(row[entitlement]) : false;
  return allowed ? { user, craftsmanId } : null;
}

async function limited(scope: string, userId: number, perMinute = 30) {
  const ip = clientIpFromHeaders(await headers());
  return !rateLimit(`${scope}:${userId}`, perMinute, 60_000) || !rateLimit(`${scope}-ip:${ip}`, perMinute * 2, 60_000);
}

/* --------------------------------- CRM --------------------------------- */

export async function saveCustomerAction(_prev: GrowthState, formData: FormData): Promise<GrowthState> {
  const ctx = await workspace("crm");
  if (!ctx) return { error: "نظام دفتر العملاء متاح في باقة أعلى — رقّي باقتك من صفحة الاشتراك." };
  if (await limited("crm", ctx.user.id)) return { error: "محاولات كتير — استنى شوية." };

  const id = clampInt(str(formData, "id"), 0, 10_000_000, 0);
  const name = clean(str(formData, "name"), FIELD.name);
  const phone = cleanPhone(str(formData, "phone"));
  const city = clean(str(formData, "city"), FIELD.category);
  const notes = clean(str(formData, "notes"), FIELD.note);
  const totalDue = clampInt(str(formData, "totalDue"), 0, 10_000_000, 0);
  if (name.length < 2) return { error: "اكتب اسم العميل." };

  if (id > 0) {
    const [updated] = await db
      .update(craftsmanCustomers)
      .set({ name, phone, city, notes, totalDue, lastContactAt: new Date() })
      .where(and(eq(craftsmanCustomers.id, id), eq(craftsmanCustomers.craftsmanId, ctx.craftsmanId)))
      .returning({ id: craftsmanCustomers.id });
    if (!updated) {
      await logSecurityEvent({
        type: "request.denied",
        severity: "warning",
        userId: ctx.user.id,
        path: "/action:crm",
        message: "attempt to edit a customer from another workspace",
      });
      return { error: "العميل ده مش في دفترك." };
    }
    revalidatePath("/dashboard/crm");
    return { ok: "تم تحديث بيانات العميل." };
  }

  const [{ n } = { n: 0 }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(craftsmanCustomers)
    .where(eq(craftsmanCustomers.craftsmanId, ctx.craftsmanId));
  if (Number(n) >= 300) return { error: "وصلت لحد ٣٠٠ عميل في الدفتر — احذف عملاء غير نشطين الأول." };

  await db.insert(craftsmanCustomers).values({ craftsmanId: ctx.craftsmanId, name, phone, city, notes, totalDue });
  revalidatePath("/dashboard/crm");
  return { ok: "تمت إضافة العميل لدفترك." };
}

export async function deleteCustomerAction(_prev: GrowthState, formData: FormData): Promise<GrowthState> {
  const ctx = await workspace("crm");
  if (!ctx) return { error: "غير متاح في باقتك." };
  const id = clampInt(str(formData, "id"), 0, 10_000_000, 0);
  const [row] = await db
    .delete(craftsmanCustomers)
    .where(and(eq(craftsmanCustomers.id, id), eq(craftsmanCustomers.craftsmanId, ctx.craftsmanId)))
    .returning({ id: craftsmanCustomers.id });
  revalidatePath("/dashboard/crm");
  return row ? { ok: "تم حذف العميل وكل سجلاته." } : { error: "العميل مش في دفترك." };
}

export async function addInteractionAction(_prev: GrowthState, formData: FormData): Promise<GrowthState> {
  const ctx = await workspace("crm");
  if (!ctx) return { error: "غير متاح في باقتك." };
  if (await limited("crm-log", ctx.user.id, 40)) return { error: "محاولات كتير — استنى شوية." };
  const customerId = clampInt(str(formData, "customerId"), 1, 10_000_000, 1);
  const kind = ["visit", "call", "job", "payment", "note"].includes(str(formData, "kind"))
    ? str(formData, "kind")
    : "note";
  const summary = clean(str(formData, "summary"), FIELD.message);
  const amount = clampInt(str(formData, "amount"), 0, 10_000_000, 0);
  if (summary.length < 2) return { error: "اكتب تفاصيل التعامل." };

  const [owned] = await db
    .select({ id: craftsmanCustomers.id })
    .from(craftsmanCustomers)
    .where(and(eq(craftsmanCustomers.id, customerId), eq(craftsmanCustomers.craftsmanId, ctx.craftsmanId)))
    .limit(1);
  if (!owned) return { error: "العميل مش في دفترك." };

  await db.insert(customerInteractions).values({ craftsmanId: ctx.craftsmanId, customerId, kind, summary, amount });
  await db
    .update(craftsmanCustomers)
    .set({ lastContactAt: new Date() })
    .where(eq(craftsmanCustomers.id, customerId));
  revalidatePath("/dashboard/crm");
  return { ok: "تم تسجيل التعامل." };
}

export async function addReminderAction(_prev: GrowthState, formData: FormData): Promise<GrowthState> {
  const ctx = await workspace("crm");
  if (!ctx) return { error: "غير متاح في باقتك." };
  const title = clean(str(formData, "title"), FIELD.title);
  const due = new Date(str(formData, "dueAt"));
  const customerId = clampInt(str(formData, "customerId"), 0, 10_000_000, 0) || null;
  if (title.length < 2 || Number.isNaN(due.getTime())) return { error: "اكتب عنوان التذكير وتاريخ صحيح." };
  if (due.getTime() > Date.now() + 3 * 365 * 86_400_000) return { error: "التاريخ بعيد جداً." };

  await db.insert(serviceReminders).values({
    craftsmanId: ctx.craftsmanId,
    customerId,
    title,
    dueAt: due,
    notes: clean(str(formData, "notes"), FIELD.note),
  });
  revalidatePath("/dashboard/crm");
  return { ok: "تم حفظ التذكير." };
}

export async function completeReminderAction(_prev: GrowthState, formData: FormData): Promise<GrowthState> {
  const ctx = await workspace("crm");
  if (!ctx) return { error: "غير متاح في باقتك." };
  const id = clampInt(str(formData, "id"), 0, 10_000_000, 0);
  const [row] = await db
    .update(serviceReminders)
    .set({ status: "done" })
    .where(and(eq(serviceReminders.id, id), eq(serviceReminders.craftsmanId, ctx.craftsmanId)))
    .returning({ id: serviceReminders.id });
  revalidatePath("/dashboard/crm");
  return row ? { ok: "تم إقفال التذكير." } : { error: "التذكير غير موجود." };
}

/* ------------------------- Accounts & inventory ------------------------- */

export async function addLedgerAction(_prev: GrowthState, formData: FormData): Promise<GrowthState> {
  const ctx = await workspace("inventory");
  if (!ctx) return { error: "نظام الحسابات والمخزون متاح في باقة أعلى." };
  if (await limited("ledger", ctx.user.id, 40)) return { error: "محاولات كتير — استنى شوية." };
  const kind = str(formData, "kind") === "expense" ? "expense" : "income";
  const amount = clampInt(str(formData, "amount"), 1, 10_000_000, 1);
  const category = clean(str(formData, "category"), FIELD.category);
  const note = clean(str(formData, "note"), FIELD.note);
  await db.insert(ledgerEntries).values({ craftsmanId: ctx.craftsmanId, kind, amount, category, note });
  revalidatePath("/dashboard/inventory");
  return { ok: kind === "income" ? "تم تسجيل الإيراد." : "تم تسجيل المصروف." };
}

export async function saveInventoryItemAction(_prev: GrowthState, formData: FormData): Promise<GrowthState> {
  const ctx = await workspace("inventory");
  if (!ctx) return { error: "غير متاح في باقتك." };
  const id = clampInt(str(formData, "id"), 0, 10_000_000, 0);
  const name = clean(str(formData, "name"), FIELD.name);
  const unit = clean(str(formData, "unit"), 20) || "قطعة";
  const quantity = clampInt(str(formData, "quantity"), 0, 1_000_000, 0);
  const lowAt = clampInt(str(formData, "lowAt"), 0, 100_000, 3);
  const unitCost = clampInt(str(formData, "unitCost"), 0, 10_000_000, 0);
  if (name.length < 2) return { error: "اكتب اسم الخامة." };

  const [{ n } = { n: 0 }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(inventoryItems)
    .where(eq(inventoryItems.craftsmanId, ctx.craftsmanId));
  if (id === 0 && Number(n) >= 200) return { error: "وصلت لحد ٢٠٠ خامة في المخزون." };

  if (id > 0) {
    const [row] = await db
      .update(inventoryItems)
      .set({ name, unit, quantity, lowAt, unitCost, updatedAt: new Date() })
      .where(and(eq(inventoryItems.id, id), eq(inventoryItems.craftsmanId, ctx.craftsmanId)))
      .returning({ id: inventoryItems.id });
    if (!row) return { error: "الخامة مش في مخزونك." };
  } else {
    await db.insert(inventoryItems).values({ craftsmanId: ctx.craftsmanId, name, unit, quantity, lowAt, unitCost });
  }
  revalidatePath("/dashboard/inventory");
  return { ok: "تم حفظ الخامة." };
}

export async function adjustStockAction(_prev: GrowthState, formData: FormData): Promise<GrowthState> {
  const ctx = await workspace("inventory");
  if (!ctx) return { error: "غير متاح في باقتك." };
  const id = clampInt(str(formData, "id"), 1, 10_000_000, 1);
  const delta = clampInt(str(formData, "delta"), -1_000_000, 1_000_000, 0);
  if (!delta) return { error: "اكتب كمية." };
  const [row] = await db
    .update(inventoryItems)
    .set({ quantity: sql`greatest(0, ${inventoryItems.quantity} + ${delta})`, updatedAt: new Date() })
    .where(and(eq(inventoryItems.id, id), eq(inventoryItems.craftsmanId, ctx.craftsmanId)))
    .returning({ quantity: inventoryItems.quantity, lowAt: inventoryItems.lowAt, name: inventoryItems.name });
  if (!row) return { error: "الخامة مش في مخزونك." };
  revalidatePath("/dashboard/inventory");
  if (row.quantity <= row.lowAt) {
    await notifyUser(ctx.user.id, {
      type: "system",
      title: "مخزون منخفض",
      body: `«${row.name}» وصل ${row.quantity} — اطلب توريد قبل ما يخلص.`,
      link: "/dashboard/inventory",
    });
  }
  return { ok: `تم تحديث الكمية (${row.quantity}).` };
}

export async function deleteInventoryItemAction(_prev: GrowthState, formData: FormData): Promise<GrowthState> {
  const ctx = await workspace("inventory");
  if (!ctx) return { error: "غير متاح في باقتك." };
  const id = clampInt(str(formData, "id"), 1, 10_000_000, 1);
  const [row] = await db
    .delete(inventoryItems)
    .where(and(eq(inventoryItems.id, id), eq(inventoryItems.craftsmanId, ctx.craftsmanId)))
    .returning({ id: inventoryItems.id });
  revalidatePath("/dashboard/inventory");
  return row ? { ok: "تم حذف الخامة." } : { error: "الخامة غير موجودة." };
}

/* ------------------------------- Academy ------------------------------- */

/** Complete one lesson — the certificate is granted by the server only when all are done. */
export async function completeLessonAction(_prev: GrowthState, formData: FormData): Promise<GrowthState> {
  const user = await getCurrentUser();
  if (!user) return { error: "سجّل الدخول الأول." };
  if (await limited("academy", user.id, 60)) return { error: "محاولات كتير — استنى شوية." };
  const courseId = clampInt(str(formData, "courseId"), 1, 10_000_000, 1);
  const lessonId = clampInt(str(formData, "lessonId"), 1, 10_000_000, 1);

  const [course] = await db
    .select({ id: academyCourses.id, active: academyCourses.active })
    .from(academyCourses)
    .where(and(eq(academyCourses.id, courseId), eq(academyCourses.active, true)))
    .limit(1);
  if (!course) return { error: "الدورة غير متاحة." };
  const [lesson] = await db
    .select({ id: academyLessons.id })
    .from(academyLessons)
    .where(and(eq(academyLessons.id, lessonId), eq(academyLessons.courseId, courseId)))
    .limit(1);
  if (!lesson) return { error: "الدرس غير موجود." };

  const [{ total } = { total: 0 }] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(academyLessons)
    .where(eq(academyLessons.courseId, courseId));
  const [{ done } = { done: 0 }] = await db
    .select({ done: sql<number>`count(*)::int` })
    .from(academyProgress)
    .where(and(eq(academyProgress.courseId, courseId), eq(academyProgress.userId, user.id), sql`${academyProgress.completedAt} is not null`));

  const completed = Math.min(Number(total ?? 0), Number(done ?? 0) + 1);
  const finished = Number(total ?? 0) > 0 && completed >= Number(total);
  const code = finished ? `HRF-C-${courseId}-${user.id}-${Date.now().toString(36).toUpperCase()}` : "";

  await db
    .insert(academyProgress)
    .values({
      courseId,
      userId: user.id,
      completedLessons: completed,
      certificateCode: code,
      completedAt: finished ? new Date() : null,
    })
    .onConflictDoUpdate({
      target: [academyProgress.courseId, academyProgress.userId],
      set: {
        completedLessons: completed,
        updatedAt: new Date(),
        ...(finished ? { certificateCode: code, completedAt: new Date() } : {}),
      },
    });

  if (finished) {
    const craftsmanId = await workspaceCraftsmanId(user.id);
    if (craftsmanId) await refreshAchievementsFor(craftsmanId);
    await notifyUser(user.id, {
      type: "system",
      title: "شهادة إتمام دورة",
      body: "خلّصت الدورة — شهادتك جاهزة في لوحة الأكاديمية.",
      link: "/dashboard/academy",
    });
  }
  revalidatePath("/dashboard/academy");
  return { ok: finished ? "مبروك! خلّصت الدورة وشهادتك اتسجلت." : "تم تسجيل إتمام الدرس." };
}

/** Owner/team: create or update a course (content management). */
export async function saveCourseAction(_prev: GrowthState, formData: FormData): Promise<GrowthState> {
  const access = await requirePermission("settings.manage");
  const id = clampInt(str(formData, "id"), 0, 10_000_000, 0);
  const title = clean(str(formData, "title"), FIELD.title);
  const summary = clean(str(formData, "summary"), FIELD.description);
  const craft = clean(str(formData, "craft"), FIELD.category);
  const level = ["beginner", "intermediate", "pro"].includes(str(formData, "level")) ? str(formData, "level") : "beginner";
  const active = str(formData, "active") === "on";
  if (title.length < 3) return { error: "اكتب عنوان الدورة." };
  const slug = `course-${id || Date.now().toString(36)}`;

  if (id > 0) {
    await db
      .update(academyCourses)
      .set({ title, summary, craft, level, active })
      .where(eq(academyCourses.id, id));
  } else {
    await db.insert(academyCourses).values({ slug, title, summary, craft, level, active, createdBy: access.user.id });
  }
  await logAdminAction({
    actorId: access.user.id,
    actorRole: access.role,
    action: id ? "academy.course_update" : "academy.course_create",
    targetType: "academy_course",
    targetId: id || title,
  });
  revalidatePath("/dashboard/academy");
  revalidatePath("/academy");
  return { ok: "تم حفظ الدورة." };
}

export async function addLessonAction(_prev: GrowthState, formData: FormData): Promise<GrowthState> {
  const access = await requirePermission("settings.manage");
  const courseId = clampInt(str(formData, "courseId"), 1, 10_000_000, 1);
  const title = clean(str(formData, "title"), FIELD.title);
  const body = clean(str(formData, "body"), FIELD.body);
  const durationMinutes = clampInt(str(formData, "durationMinutes"), 1, 600, 5);
  if (title.length < 3) return { error: "اكتب عنوان الدرس." };
  const [course] = await db.select({ id: academyCourses.id }).from(academyCourses).where(eq(academyCourses.id, courseId)).limit(1);
  if (!course) return { error: "الدورة غير موجودة." };
  const [{ n } = { n: 0 }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(academyLessons)
    .where(eq(academyLessons.courseId, courseId));
  if (Number(n) >= 60) return { error: "حد الدروس ٦٠ لكل دورة." };
  await db.insert(academyLessons).values({ courseId, title, body, durationMinutes, sortOrder: Number(n) + 1 });
  await logAdminAction({
    actorId: access.user.id,
    actorRole: access.role,
    action: "academy.lesson_create",
    targetType: "academy_course",
    targetId: courseId,
  });
  revalidatePath("/dashboard/academy");
  return { ok: "تم إضافة الدرس." };
}

/* ------------------------ Ambassadors & referrals ---------------------- */

export async function setAmbassadorAction(_prev: GrowthState, formData: FormData): Promise<GrowthState> {
  const access = await requirePermission("users.manage");
  const email = clean(str(formData, "email"), 160).toLowerCase();
  const action = str(formData, "action") === "remove" ? "remove" : "add";
  const rewardsNote = clean(str(formData, "rewardsNote"), FIELD.note);
  const [target] = await db.select({ id: users.id, name: users.name }).from(users).where(eq(users.email, email)).limit(1);
  if (!target) return { error: "مفيش حساب بالبريد ده." };

  if (action === "remove") {
    await db.delete(ambassadorProfiles).where(eq(ambassadorProfiles.userId, target.id));
    await logAdminAction({ actorId: access.user.id, actorRole: access.role, action: "ambassador.remove", targetType: "user", targetId: target.id });
    revalidatePath("/dashboard/ambassadors");
    return { ok: "تم إنهاء صفة السفير." };
  }

  await db
    .insert(ambassadorProfiles)
    .values({ userId: target.id, rewardsNote, createdBy: access.user.id })
    .onConflictDoUpdate({ target: ambassadorProfiles.userId, set: { status: "active", rewardsNote } });
  await logAdminAction({ actorId: access.user.id, actorRole: access.role, action: "ambassador.add", targetType: "user", targetId: target.id });
  await notifyUser(target.id, {
    type: "system",
    title: "أنت سفير حِرفتي 🎉",
    body: "اتاخترت سفير للمنصة — صفحتك وبادج السفير ظهروا في حسابك.",
    link: "/dashboard/referrals",
  });
  revalidatePath("/dashboard/ambassadors");
  return { ok: `تم تعيين ${target.name} سفيراً.` };
}

/** Any signed-in user can claim a referral code once (self-referral is refused). */
export async function claimReferralAction(_prev: GrowthState, formData: FormData): Promise<GrowthState> {
  const user = await getCurrentUser();
  if (!user) return { error: "سجّل الدخول الأول." };
  const ip = clientIpFromHeaders(await headers());
  if (!rateLimit(`ref:${user.id}`, 5, 60_000) || !rateLimit(`ref-ip:${ip}`, 10, 60_000)) {
    return { error: "محاولات كتير — استنى شوية." };
  }
  const code = clean(str(formData, "code"), FIELD.code).toUpperCase();
  const match = /^H-([0-9A-Z]+)$/.exec(code);
  if (!match) return { error: "كود الإحالة غير صحيح." };
  const referrerId = parseInt(match[1], 36);
  if (!Number.isFinite(referrerId) || referrerId === user.id) return { error: "الكود غير صالح." };
  if (await referralCode(referrerId) !== code) return { error: "الكود غير صالح." };
  const [referrer] = await db.select({ id: users.id, status: users.status }).from(users).where(eq(users.id, referrerId)).limit(1);
  if (!referrer || referrer.status !== "active") return { error: "الكود غير صالح." };

  const [existing] = await db.select({ id: referrals.id }).from(referrals).where(eq(referrals.invitedUserId, user.id)).limit(1);
  if (existing) return { error: "الدعوة دي اتسجلت قبل كده." };

  await db.insert(referrals).values({ referrerUserId: referrerId, invitedUserId: user.id, code, status: "joined" });
  revalidatePath("/dashboard/referrals");
  return { ok: "تم تسجيل الإحالة — شكراً!" };
}

export async function markReferralRewardAction(_prev: GrowthState, formData: FormData): Promise<GrowthState> {
  const access = await requirePermission("users.manage");
  const id = clampInt(str(formData, "id"), 1, 10_000_000, 1);
  const status = ["joined", "qualified"].includes(str(formData, "status")) ? str(formData, "status") : "joined";
  const rewardNote = clean(str(formData, "rewardNote"), FIELD.note);
  const [row] = await db.update(referrals).set({ status, rewardNote }).where(eq(referrals.id, id)).returning({ id: referrals.id, referrer: referrals.referrerUserId });
  if (!row) return { error: "الإحالة غير موجودة." };
  await logAdminAction({ actorId: access.user.id, actorRole: access.role, action: "referral.reward", targetType: "referral", targetId: id, meta: { status } });
  await notifyUser(row.referrer, {
    type: "system",
    title: "تحديث مكافأة إحالة",
    body: rewardNote || (status === "qualified" ? "الإحالة اتحسبت كمكافأة مؤكدة." : "الإحالة اتحفظت."),
    link: "/dashboard/referrals",
  });
  revalidatePath("/dashboard/referrals");
  revalidatePath("/dashboard/ambassadors");
  return { ok: "تم تحديث الإحالة." };
}

/* ----------------------------- Badges sync ----------------------------- */

/** Recompute the craftsman's badges from live numbers (server-only thresholds). */
export async function refreshBadgesAction(_prev: GrowthState, formData: FormData): Promise<GrowthState> {
  void formData;
  const ctx = await workspace(null);
  if (!ctx) return { error: "مفيش ملف حرفي على الحساب." };
  if (await limited("badges", ctx.user.id, 6)) return { error: "جرّب بعد شوية." };
  const added = await refreshAchievementsFor(ctx.craftsmanId);
  revalidatePath("/dashboard/achievements");
  void sanitizeText;
  return { ok: added ? "تم تحديث أوسمتك من أرقامك الحقيقية." : "مفيش أوسمة جديدة دلوقتي." };
}

/* ------------------------------------------------------------------ */
/* Single-argument wrappers for <form action> and ConfirmAction         */
/* (the state versions above stay for useActionState forms)            */
/* ------------------------------------------------------------------ */

export async function deleteCustomer(formData: FormData) {
  await deleteCustomerAction({}, formData);
}
export async function deleteInventoryItem(formData: FormData) {
  await deleteInventoryItemAction({}, formData);
}
export async function removeAmbassador(formData: FormData) {
  await setAmbassadorAction({}, formData);
}
export async function markReferralReward(formData: FormData) {
  await markReferralRewardAction({}, formData);
}
