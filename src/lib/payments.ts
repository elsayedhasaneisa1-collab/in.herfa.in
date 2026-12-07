import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { pushNotificationRows } from "@/lib/push";
import { db } from "@/db";
import {
  craftsmen,
  notifications,
  paymentMethods,
  payments,
  plans,
  subscriptions,
  users,
  discountCodes,} from "@/db/schema";
import { logAdminAction, logSecurityEvent } from "@/lib/audit";
import { isAllowedImageDataUrl, normalizeWalletNumber } from "@/lib/security";

export const PAYMENT_PROVIDERS = [
  { key: "vodafone_cash", label: "فودافون كاش", accent: "#e60000" },
  { key: "etisalat_cash", label: "إتصالات كاش", accent: "#8dc63f" },
] as const;

export const PAYMENT_PROVIDER_KEYS = PAYMENT_PROVIDERS.map((p) => p.key);

export function providerLabel(key: string) {
  return PAYMENT_PROVIDERS.find((p) => p.key === key)?.label ?? "محفظة إلكترونية";
}

export const PAYMENT_STATUS = [
  { key: "pending", label: "قيد المراجعة", tone: "bg-gold/15 text-[#8a6412]" },
  { key: "approved", label: "تم الاعتماد", tone: "bg-olive/15 text-olive" },
  { key: "rejected", label: "مرفوض", tone: "bg-clay/15 text-clay" },
  { key: "expired", label: "منتهي", tone: "bg-ink/10 text-ink-3" },
] as const;

export function paymentStatusMeta(status: string) {
  return PAYMENT_STATUS.find((s) => s.key === status) ?? PAYMENT_STATUS[0];
}

const PERIOD_DAYS: Record<string, number> = { month: 30, year: 365, once: 365 };

/* --------------------------- payment methods ---------------------------- */

/** Active wallets for the checkout screen (signed-in users only). */
export async function getActivePaymentMethods() {
  return db
    .select()
    .from(paymentMethods)
    .where(eq(paymentMethods.active, true))
    .orderBy(paymentMethods.sortOrder, paymentMethods.id)
    .limit(10);
}

export async function getAllPaymentMethods() {
  return db.select().from(paymentMethods).orderBy(paymentMethods.sortOrder, paymentMethods.id).limit(50);
}

export async function savePaymentMethod(input: {
  id?: number;
  provider: string;
  accountName: string;
  walletNumber: string;
  instructions: string;
  active: boolean;
  sortOrder: number;
}) {
  if (!PAYMENT_PROVIDER_KEYS.includes(input.provider as (typeof PAYMENT_PROVIDER_KEYS)[number])) {
    return { ok: false as const, error: "نوع المحفظة غير معروف." };
  }
  const walletNumber = normalizeWalletNumber(input.walletNumber);
  if (!walletNumber) return { ok: false as const, error: "رقم المحفظة غير صحيح." };
  const values = {
    provider: input.provider,
    accountName: input.accountName.slice(0, 120),
    walletNumber,
    instructions: input.instructions.slice(0, 500),
    active: input.active,
    sortOrder: Number.isFinite(input.sortOrder) ? Math.max(0, Math.min(99, input.sortOrder)) : 0,
    updatedAt: new Date(),
  };
  if (input.id) {
    await db.update(paymentMethods).set(values).where(eq(paymentMethods.id, input.id));
    return { ok: true as const, id: input.id };
  }
  const [row] = await db.insert(paymentMethods).values(values).returning({ id: paymentMethods.id });
  return { ok: true as const, id: row.id };
}

export async function deletePaymentMethod(id: number) {
  await db.delete(paymentMethods).where(eq(paymentMethods.id, id));
}

/* ---------------------------- receipts storage -------------------------- */

const PRIVATE_BUCKET = "hirfa-private";

/**
 * Receipts are financial evidence: they go to a PRIVATE bucket (never the
 * public media bucket) and are only ever read by the owner through a
 * server-side endpoint. Falls back to an inline data URL when storage is off.
 */
export async function storePrivateReceipt(dataUrl: string) {
  const checked = isAllowedImageDataUrl(dataUrl, 4_000_000);
  if (!checked) return null;
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) return { ref: dataUrl, storage: "inline" as const };

  const base64 = dataUrl.split(",")[1] ?? "";
  const objectPath = `receipts/${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.jpg`;
  try {
    await fetch(`${supabaseUrl}/storage/v1/bucket`, {
      method: "POST",
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ id: PRIVATE_BUCKET, name: PRIVATE_BUCKET, public: false }),
    }).catch(() => undefined);
    const upload = await fetch(`${supabaseUrl}/storage/v1/object/${PRIVATE_BUCKET}/${objectPath}`, {
      method: "POST",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": checked.mime,
        "x-upsert": "false",
      },
      body: new Uint8Array(Buffer.from(base64, "base64")),
    });
    if (!upload.ok) return { ref: dataUrl, storage: "inline" as const };
    return { ref: `storage:${objectPath}`, storage: "private" as const };
  } catch {
    return { ref: dataUrl, storage: "inline" as const };
  }
}

/** Owner-only signed link (60 s) to a private receipt object. */
export async function signedReceiptUrl(ref: string) {
  if (!ref.startsWith("storage:")) return null;
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) return null;
  const path = ref.slice("storage:".length);
  try {
    const res = await fetch(`${supabaseUrl}/storage/v1/object/sign/${PRIVATE_BUCKET}/${path}`, {
      method: "POST",
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ expiresIn: 60 }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { signedURL?: string };
    return data.signedURL ? `${supabaseUrl}/storage/v1${data.signedURL}` : null;
  } catch {
    return null;
  }
}

/* ----------------------------- user payments ---------------------------- */

export type SubmitPaymentInput = {
  userId: number;
  planSlug: string;
  methodId: number;
  reference: string;
  transferDate: string;
  receiptDataUrl: string;
  idempotencyKey: string;
  /** optional owner-created discount code, validated server-side */
  discountCode?: string;
};

/**
 * Burn one use of a discount code. When it runs out (or expires) the row is deleted
 * for good — spent codes never linger in the database.
 */
async function consumeDiscountCode(code: string) {
  try {
    const [row] = await db
      .update(discountCodes)
      .set({ usedCount: sql`${discountCodes.usedCount} + 1` })
      .where(eq(discountCodes.code, code))
      .returning({ used: discountCodes.usedCount, max: discountCodes.maxUses });
    if (row && row.used >= row.max) {
      await db.delete(discountCodes).where(eq(discountCodes.code, code));
    }
  } catch {
    /* a failed burn must never roll back a submitted payment */
  }
}

export async function submitPayment(input: SubmitPaymentInput) {
  const [plan] = await db.select().from(plans).where(eq(plans.slug, input.planSlug)).limit(1);
  if (!plan || !plan.active) return { ok: false as const, error: "الباقة غير متاحة." };
  if (plan.price <= 0) return { ok: false as const, error: "الباقة دي مجانية ومش محتاجة دفع." };

  const [method] = await db
    .select()
    .from(paymentMethods)
    .where(and(eq(paymentMethods.id, input.methodId), eq(paymentMethods.active, true)))
    .limit(1);
  if (!method) return { ok: false as const, error: "وسيلة الدفع غير متاحة." };

  const [craftsman] = await db
    .select({ id: craftsmen.id })
    .from(craftsmen)
    .where(eq(craftsmen.userId, input.userId))
    .limit(1);
  if (!craftsman) return { ok: false as const, error: "الحساب مش مربوط بملف حرفي." };

  const reference = input.reference.replace(/[^\w-]/g, "").slice(0, 40);
  if (reference.length < 4) return { ok: false as const, error: "اكتب رقم عملية التحويل." };

  const transferDate = new Date(input.transferDate);
  if (Number.isNaN(transferDate.getTime())) return { ok: false as const, error: "تاريخ التحويل غير صحيح." };
  const now = Date.now();
  if (transferDate.getTime() > now + 86_400_000) {
    return { ok: false as const, error: "تاريخ التحويل غير صحيح." };
  }
  if (transferDate.getTime() < now - 30 * 86_400_000) {
    return { ok: false as const, error: "تاريخ التحويل قديم، تواصل مع الدعم." };
  }

  const existing = await db
    .select({ id: payments.id })
    .from(payments)
    .where(and(eq(payments.userId, input.userId), eq(payments.status, "pending")))
    .limit(1);
  if (existing.length) {
    return { ok: false as const, error: "عندك طلب دفع قيد المراجعة بالفعل.", pendingId: existing[0].id };
  }

  // Discount codes are owner-created: validated here, never trusted from the client.
  let discount = 0;
  let appliedCode = "";
  if (input.discountCode) {
    const { findUsableCode, discountAmount } = await import("@/lib/market");
    const codeRow = await findUsableCode(input.discountCode, plan.slug);
    if (!codeRow) return { ok: false as const, error: "كود الخصم غير صالح أو خلص أو انتهت مدته." };
    discount = discountAmount(codeRow, plan.price);
    appliedCode = codeRow.code;
  }
  const payable = Math.max(0, plan.price - discount);

  const receipt = await storePrivateReceipt(input.receiptDataUrl);
  if (!receipt) return { ok: false as const, error: "الإيصال لازم يكون صورة JPG أو PNG أقل من 4 ميجا." };

  const idempotencyKey = input.idempotencyKey.slice(0, 80) || crypto.randomUUID();

  try {
    const [created] = await db
      .insert(payments)
      .values({
        userId: input.userId,
        craftsmanId: craftsman.id,
        planId: plan.id,
        amount: payable, // server-side price minus a validated discount — the client can never override it
        discountCode: appliedCode,
        discountAmount: discount,
        methodId: method.id,
        provider: method.provider,
        walletSnapshot: method.walletNumber,
        reference,
        transferDate,
        receiptImage: receipt.ref,
        status: "pending",
        idempotencyKey,
        expiresAt: new Date(Date.now() + 14 * 86_400_000),
      })
      .returning({ id: payments.id });
    await logSecurityEvent({
      type: "payment.submitted",
      userId: input.userId,
      path: "/checkout",
      message: `payment #${created.id} submitted`,
      meta: { planId: plan.id, amount: payable, discount, appliedCode, provider: method.provider },
    });
    if (appliedCode) await consumeDiscountCode(appliedCode);
    return { ok: true as const, id: created.id };
  } catch {
    const [dup] = await db
      .select({ id: payments.id })
      .from(payments)
      .where(eq(payments.idempotencyKey, idempotencyKey))
      .limit(1);
    if (dup) return { ok: true as const, id: dup.id, duplicate: true };
    return { ok: false as const, error: "تعذّر تسجيل طلب الدفع." };
  }
}

export async function getPaymentsForUser(userId: number) {
  return db
    .select({
      payment: payments,
      planName: plans.name,
      planSlug: plans.slug,
    })
    .from(payments)
    .innerJoin(plans, eq(plans.id, payments.planId))
    .where(eq(payments.userId, userId))
    .orderBy(desc(payments.createdAt))
    .limit(20);
}

export async function getAdminPayments(status?: string, page = 1, pageSize = 20) {
  const size = Math.min(Math.max(pageSize, 5), 50);
  const offset = (Math.max(page, 1) - 1) * size;
  const where = status && status !== "all" ? eq(payments.status, status) : undefined;
  const rows = await db
    .select({
      payment: payments,
      userName: users.name,
      userEmail: users.email,
      planName: plans.name,
      planPeriod: plans.period,
      methodLabel: paymentMethods.accountName,
    })
    .from(payments)
    .innerJoin(users, eq(users.id, payments.userId))
    .innerJoin(plans, eq(plans.id, payments.planId))
    .leftJoin(paymentMethods, eq(paymentMethods.id, payments.methodId))
    .where(where)
    .orderBy(desc(payments.createdAt))
    .limit(size)
    .offset(offset);
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(payments)
    .where(where);
  return { rows, total: count, page: Math.max(page, 1), pageSize: size };
}

export async function getPaymentForOwner(id: number) {
  const rows = await db
    .select({
      payment: payments,
      userName: users.name,
      userEmail: users.email,
      userPhone: users.phone,
      planName: plans.name,
      planPeriod: plans.period,
    })
    .from(payments)
    .innerJoin(users, eq(users.id, payments.userId))
    .innerJoin(plans, eq(plans.id, payments.planId))
    .where(eq(payments.id, id))
    .limit(1);
  return rows[0] ?? null;
}

/* -------------------------- owner review workflow ----------------------- */

async function notify(userId: number, title: string, body: string, link: string) {
  pushNotificationRows(
await db.insert(notifications).values({ userId, title, body, link, type: "system" }).returning({ userId: notifications.userId, title: notifications.title, body: notifications.body, link: notifications.link, type: notifications.type }),
);
}

/** Approves a transfer and activates the subscription — inside one transaction. */
export async function approvePayment(paymentId: number, actorId: number, note = "") {
  const result = await db.transaction(async (tx) => {
    const [payment] = await tx.select().from(payments).where(eq(payments.id, paymentId)).limit(1);
    if (!payment) return { ok: false as const, error: "الطلب غير موجود." };
    if (payment.status !== "pending") return { ok: false as const, error: "تمت مراجعة الطلب بالفعل." };

    const [plan] = await tx.select().from(plans).where(eq(plans.id, payment.planId)).limit(1);
    if (!plan) return { ok: false as const, error: "الباقة غير موجودة." };

    const [previous] = await tx
      .select()
      .from(payments)
      .where(and(eq(payments.userId, payment.userId), eq(payments.status, "approved")))
      .limit(1);
    void previous;

    const [updated] = await tx
      .update(payments)
      .set({
        status: "approved",
        reviewedBy: actorId,
        reviewedAt: new Date(),
        adminNote: note.slice(0, 300),
        updatedAt: new Date(),
      })
      .where(and(eq(payments.id, paymentId), eq(payments.status, "pending")))
      .returning({ id: payments.id });
    if (!updated) return { ok: false as const, error: "تمت مراجعة الطلب بالفعل." };

    if (payment.craftsmanId) {
      const days = PERIOD_DAYS[plan.period] ?? 30;
      const [existing] = await tx
        .select()
        .from(subscriptions)
        .where(eq(subscriptions.craftsmanId, payment.craftsmanId))
        .limit(1);
      const base = existing?.endsAt && existing.endsAt > new Date() ? existing.endsAt : new Date();
      const endsAt = new Date(base.getTime() + days * 86_400_000);
      if (existing) {
        await tx
          .update(subscriptions)
          .set({ planId: plan.id, status: "active", startedAt: new Date(), endsAt })
          .where(eq(subscriptions.id, existing.id));
      } else {
        await tx.insert(subscriptions).values({
          craftsmanId: payment.craftsmanId,
          planId: plan.id,
          status: "active",
          startedAt: new Date(),
          endsAt,
        });
      }
      await tx
        .update(craftsmen)
        .set({
          planId: plan.id,
          accountType: plan.category === "company" ? "company" : "individual",
          featuredOrder: plan.searchBoost,
          featured: plan.searchBoost >= 60,
        })
        .where(eq(craftsmen.id, payment.craftsmanId));
      pushNotificationRows(
await tx.insert(notifications).values({
        userId: payment.userId,
        title: "تم تفعيل اشتراكك",
        body: `باقة ${plan.name} مفعّلة حتى ${endsAt.toLocaleDateString("ar-EG-u-nu-latn")}.`,
        link: "/dashboard/subscription",
        type: "system",
      }).returning({ userId: notifications.userId, title: notifications.title, body: notifications.body, link: notifications.link, type: notifications.type }),
);
    }
    return { ok: true as const };
  });

  if (result.ok) {
    await logAdminAction({
      actorId,
      actorRole: "owner",
      action: "payment.approve",
      targetType: "payment",
      targetId: paymentId,
      meta: { amount: undefined },
    });
    await logSecurityEvent({
      type: "payment.review",
      severity: "info",
      userId: actorId,
      path: "/dashboard/payments",
      message: `payment #${paymentId} approved`,
    });
  }
  return result;
}

export async function rejectPayment(paymentId: number, actorId: number, reason: string, reupload = false) {
  if (reason.trim().length < 4) return { ok: false as const, error: "اكتب سبب الرفض." };
  const [payment] = await db.select().from(payments).where(eq(payments.id, paymentId)).limit(1);
  if (!payment) return { ok: false as const, error: "الطلب غير موجود." };
  if (payment.status !== "pending") return { ok: false as const, error: "تمت مراجعة الطلب بالفعل." };

  const [updated] = await db
    .update(payments)
    .set({
      status: "rejected",
      rejectionReason: reason.slice(0, 300),
      adminNote: reupload ? "مطلوب إعادة رفع الإيصال" : "",
      reviewedBy: actorId,
      reviewedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(and(eq(payments.id, paymentId), eq(payments.status, "pending")))
    .returning({ id: payments.id });
  if (!updated) return { ok: false as const, error: "تمت مراجعة الطلب بالفعل." };

  await notify(
    payment.userId,
    reupload ? "مطلوب إعادة رفع الإيصال" : "تم رفض إيصال الدفع",
    reason.slice(0, 300),
    "/dashboard/subscription",
  );
  await logAdminAction({
    actorId,
    actorRole: "owner",
    action: reupload ? "payment.request_reupload" : "payment.reject",
    targetType: "payment",
    targetId: paymentId,
    meta: { reason: reason.slice(0, 120) },
  });
  return { ok: true as const };
}

/** Marks stale pending transfers as expired (records are kept forever). */
export async function expireStalePayments() {
  const [rows] = await db
    .update(payments)
    .set({ status: "expired", updatedAt: new Date() })
    .where(and(eq(payments.status, "pending"), sql`${payments.expiresAt} < now()`))
    .returning({ id: payments.id });
  return rows ? 1 : 0;
}

export async function paymentsAwaitingReview() {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(payments)
    .where(inArray(payments.status, ["pending"]));
  return row?.count ?? 0;
}
