"use server";

import { and, count, eq, isNull, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { revalidatePath, revalidateTag, updateTag } from "next/cache";
import { db } from "@/db";
import {
  ads,
  craftsmen,
  favorites,
  leads,
  notifications,
  quotes,
  reports,
  reviews,
  serviceRequests,
} from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { normalizeRole } from "@/lib/permissions";
import { currentAttachmentExpiry, purgeExpiredAttachments } from "@/lib/maintenance";
import { rateLimit } from "@/lib/rate-limit";
import { sanitizeText } from "@/lib/security";
import { notifyCraftsman, notifyPlatform, notifyUser } from "@/lib/notifications";

async function visitorKeyIp(prefix: string) {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  return `${prefix}:${ip}`;
}

function safeVisitorKey(formData: FormData, prefix: string) {
  return `${prefix}:${String(formData.get("visitorKey") ?? "anon")}`;
}

function parseAttachments(raw: FormDataEntryValue | null): string[] {
  if (!raw || typeof raw !== "string") return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === "string" && (item.startsWith("data:image/") || item.startsWith("/images/")))
      .slice(0, 4);
  } catch {
    return [];
  }
}

export type PublicState = {
  ok?: boolean;
  error?: string;
  count?: number;
  trackingCode?: string;
};

export async function submitLead(_prev: PublicState, formData: FormData): Promise<PublicState> {
  const craftsmanId = Number(formData.get("craftsmanId"));
  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const area = String(formData.get("area") ?? "").trim();
  const preferredDate = String(formData.get("preferredDate") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  const serviceId = Number(formData.get("serviceId") || 0);
  const attachments = parseAttachments(formData.get("attachments"));

  if (!craftsmanId) return { error: "الطلب غير صحيح." };
  if (!name || !phone) return { error: "اكتب اسمك ورقمك عشان نتواصل معاك." };
  if (!rateLimit(await visitorKeyIp("lead"), 6, 60_000)) {
    return { error: "حاول تاني بعد دقيقة." };
  }
  void purgeExpiredAttachments();

  const [target] = await db
    .select({ userId: craftsmen.userId, name: craftsmen.name, status: craftsmen.status })
    .from(craftsmen)
    .where(eq(craftsmen.id, craftsmanId))
    .limit(1);
  if (!target || target.status !== "active") return { error: "ملف الحرفي غير متاح حاليًا." };

  const user = await getCurrentUser();
  const trackingCode = `DIR-${Math.floor(1000 + Math.random() * 9000)}`;
  const cleanName = sanitizeText(name, 80);
  const cleanMessage = sanitizeText(message, 1500);
  await db.insert(leads).values({
    craftsmanId,
    customerUserId: user?.id ?? null,
    trackingCode,
    name: cleanName,
    phone: sanitizeText(phone, 20),
    area: sanitizeText(area, 80),
    preferredDate: sanitizeText(preferredDate, 60),
    message: cleanMessage,
    attachments,
    attachmentsExpireAt: attachments.length ? await currentAttachmentExpiry() : null,
    serviceId: serviceId || null,
    source: String(formData.get("source") ?? "profile").slice(0, 40),
    status: "new",
  });

  if (target.userId) {
    await notifyUser(target.userId, {
      title: `عميل جديد طلب خدمتك: ${cleanName}`,
      body: cleanMessage ? cleanMessage.slice(0, 120) : "افتح الطلب للتواصل مع العميل.",
      link: "/dashboard/leads",
      type: "lead",
    }).catch(() => undefined);
  }
  await notifyPlatform({
    title: "طلب عميل جديد لحرفي",
    body: `${cleanName} طلب خدمة من ${target.name} — ${trackingCode}`,
    link: "/dashboard/requests",
    type: "lead",
  }).catch(() => undefined);

  revalidatePath("/dashboard/leads");
  revalidatePath("/account");
  return { ok: true, trackingCode };
}

export async function submitServiceRequest(
  _prev: PublicState,
  formData: FormData,
): Promise<PublicState> {
  const customerName = String(formData.get("customerName") ?? "").trim();
  const customerPhone = String(formData.get("customerPhone") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();
  const craft = String(formData.get("craft") ?? "").trim();
  const city = String(formData.get("city") ?? "").trim();
  const area = String(formData.get("area") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const budgetMin = Number(formData.get("budgetMin") || 0);
  const budgetMax = Number(formData.get("budgetMax") || 0);
  const preferredDate = String(formData.get("preferredDate") ?? "").trim();
  const isUrgent = formData.get("isUrgent") === "on";
  const isGroup = formData.get("isGroup") === "on";
  const groupCount = Math.min(50, Math.max(1, Number(formData.get("groupCount") || 1)));
  const attachments = parseAttachments(formData.get("attachments"));

  if (!customerName || !customerPhone || !title || !craft || !city) {
    return { error: "كمّل الحقول الأساسية (الاسم، الموبايل، عنوان الطلب، التخصص، المحافظة)." };
  }
  if (!rateLimit(await visitorKeyIp("sreq"), 4, 60_000)) {
    return { error: "أرسلت طلبات كتير في دقيقة، حاول تاني بعد شوية." };
  }
  void purgeExpiredAttachments();

  const user = await getCurrentUser();
  const trackingCode = `HRF-${Math.floor(1000 + Math.random() * 9000)}`;

  await db.insert(serviceRequests).values({
    trackingCode,
    customerUserId: user?.id ?? null,
    customerName: sanitizeText(customerName, 80),
    customerPhone: sanitizeText(customerPhone, 20),
    title: sanitizeText(title, 140),
    craft,
    city,
    area: sanitizeText(area, 80),
    description: sanitizeText(description, 2000),
    budgetMin: Number.isFinite(budgetMin) ? budgetMin : 0,
    budgetMax: Number.isFinite(budgetMax) ? budgetMax : 0,
    preferredDate: sanitizeText(preferredDate, 60),
    isUrgent,
    isGroup,
    groupCount,
    attachments,
    attachmentsExpireAt: attachments.length ? await currentAttachmentExpiry() : null,
    status: "open",
  });

  await notifyPlatform({
    title: isUrgent ? "طلب خدمة عاجل جديد" : "طلب خدمة جديد في السوق",
    body: `${title} — ${craft}، ${city} — ${trackingCode}`,
    link: "/dashboard/requests",
    type: "request",
  }).catch(() => undefined);

  // Notify matching active craftsmen; urgent requests reach available-now craftsmen first
  const matchingRows = await db
    .select({ userId: craftsmen.userId, availability: craftsmen.availability })
    .from(craftsmen)
    .where(and(eq(craftsmen.craft, craft), eq(craftsmen.city, city), eq(craftsmen.status, "active")))
    .limit(12);
  const matching = isUrgent
    ? matchingRows.filter((m) => m.availability?.availableNow !== false)
    : matchingRows;

  const notifValues = matching
    .filter((m) => Boolean(m.userId))
    .map((m) => ({
      userId: m.userId!,
      title: isUrgent ? `⚡ طلب عاجل في ${craft} — ${city}` : `طلب خدمة جديد في ${craft} — ${city}`,
      body: `${title} — تقدر تقدّم عرض سعر دلوقتي.`,
      link: "/dashboard/market",
      type: "request",
      isRead: false,
    }));

  if (notifValues.length) {
    await db.insert(notifications).values(notifValues);
  }

  revalidatePath("/requests");
  revalidatePath("/account");
  revalidatePath("/dashboard/market");
  revalidateTag("requests", "max");
  return { ok: true, trackingCode };
}

export async function acceptQuoteAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!rateLimit(`accept:${user?.id ?? String(formData.get("phone") ?? "anon")}`, 10, 60_000)) return;
  const quoteId = Number(formData.get("quoteId"));
  const requestId = Number(formData.get("requestId"));
  const phone = String(formData.get("phone") ?? "").trim();

  if (!quoteId || !requestId) return;

  const [req] = await db
    .select()
    .from(serviceRequests)
    .where(eq(serviceRequests.id, requestId))
    .limit(1);
  if (!req) return;

  const authorized =
    (user && (user.id === req.customerUserId || ["owner", "admin", "moderator"].includes(normalizeRole(user.role)))) ||
    (phone && phone === req.customerPhone);
  if (!authorized) return;

  const [chosen] = await db.select().from(quotes).where(eq(quotes.id, quoteId)).limit(1);
  if (!chosen || chosen.requestId !== requestId) return;

  const bookingDay = String(formData.get("bookingDay") ?? "").trim();
  const bookingTime = String(formData.get("bookingTime") ?? "").trim();
  const bookingAt =
    /^\d{4}-\d{2}-\d{2}$/.test(bookingDay) && /^\d{2}:\d{2}$/.test(bookingTime)
      ? `${bookingDay} ${bookingTime}`
      : "";

  await db.update(quotes).set({ status: "rejected" }).where(eq(quotes.requestId, requestId));
  await db.update(quotes).set({ status: "accepted" }).where(eq(quotes.id, quoteId));
  await db
    .update(serviceRequests)
    .set({
      status: "accepted",
      acceptedQuoteId: quoteId,
      assignedCraftsmanId: chosen.craftsmanId,
      bookingAt,
    })
    .where(eq(serviceRequests.id, requestId));

  const [craftsman] = await db
    .select({ userId: craftsmen.userId, name: craftsmen.name })
    .from(craftsmen)
    .where(eq(craftsmen.id, chosen.craftsmanId))
    .limit(1);

  if (craftsman?.userId) {
    await db.insert(notifications).values({
      userId: craftsman.userId,
      title: `تم قبول عرضك على الطلب ${req.trackingCode}!`,
      body: `العميل ${req.customerName} وافق على عرضك بقيمة ${chosen.price} ج.م${bookingAt ? ` وحجز موعد ${bookingAt}` : ""}. تواصل معاه على ${req.customerPhone}`,
      link: "/dashboard/market",
      type: "status",
      isRead: false,
    });
  }

  revalidatePath("/account");
  revalidatePath("/track");
  revalidatePath("/dashboard/market");
  revalidateTag("requests", "max");
}

export async function updateCustomerRequestStatusAction(formData: FormData) {
  const user = await getCurrentUser();
  const requestId = Number(formData.get("requestId"));
  const status = String(formData.get("status") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();

  if (!requestId || !["in_progress", "completed", "cancelled"].includes(status)) return;

  const [req] = await db
    .select()
    .from(serviceRequests)
    .where(eq(serviceRequests.id, requestId))
    .limit(1);
  if (!req) return;

  const authorized =
    (user && (user.id === req.customerUserId || ["owner", "admin", "moderator"].includes(normalizeRole(user.role)))) ||
    (phone && phone === req.customerPhone);
  if (!authorized) return;

  await db.update(serviceRequests).set({ status }).where(eq(serviceRequests.id, requestId));

  if (status === "completed" && req.assignedCraftsmanId && req.status !== "completed") {
    await db
      .update(craftsmen)
      .set({ jobsDone: sql`${craftsmen.jobsDone} + 1` })
      .where(eq(craftsmen.id, req.assignedCraftsmanId));

    const [craftsman] = await db
      .select({ userId: craftsmen.userId })
      .from(craftsmen)
      .where(eq(craftsmen.id, req.assignedCraftsmanId))
      .limit(1);

    if (craftsman?.userId) {
      await db.insert(notifications).values({
        userId: craftsman.userId,
        title: `تم تأكيد انتهاء الطلب ${req.trackingCode}`,
        body: `العميل ${req.customerName} أكد إتمام الخدمة بنجاح.`,
        link: "/dashboard/market",
        type: "status",
        isRead: false,
      });
    }
  }

  revalidatePath("/account");
  revalidatePath("/track");
  revalidatePath("/dashboard/market");
  revalidateTag("requests", "max");
  updateTag("directory");
}

export async function submitJobReviewAction(
  _prev: PublicState,
  formData: FormData,
): Promise<PublicState> {
  const user = await getCurrentUser();
  if (!user || normalizeRole(user.role) !== "customer") {
    return { error: "سجّل الدخول بحساب عميل لتقييم الخدمة." };
  }

  const requestId = Number(formData.get("requestId"));
  const craftsmanId = Number(formData.get("craftsmanId"));
  const rating = Number(formData.get("rating"));
  const comment = sanitizeText(String(formData.get("comment") ?? ""), 1200);
  if (!requestId || !craftsmanId || !Number.isInteger(rating) || rating < 1 || rating > 5 || comment.length < 8) {
    return { error: "اكتب تقييمًا واضحًا واختر عدد النجوم." };
  }

  const [request] = await db
    .select()
    .from(serviceRequests)
    .where(eq(serviceRequests.id, requestId))
    .limit(1);
  if (!request || request.customerUserId !== user.id) {
    return { error: "لا يمكن تقييم طلب لا يخص حسابك." };
  }
  if (request.reviewed || request.status !== "completed" || request.assignedCraftsmanId !== craftsmanId) {
    return { error: "لا يمكن تقييم هذه الخدمة قبل اكتمالها أو بعد تقييمها." };
  }
  const [existingReview] = await db
    .select({ id: reviews.id })
    .from(reviews)
    .where(eq(reviews.requestId, requestId))
    .limit(1);
  if (existingReview) return { error: "تم تقييم هذه الخدمة بالفعل." };

  await db.transaction(async (tx) => {
    await tx.insert(reviews).values({
      craftsmanId: request.assignedCraftsmanId!,
      requestId,
      authorUserId: user.id,
      verifiedJob: true,
      authorName: user.name,
      rating,
      comment,
      status: "published",
    });
    await tx.update(serviceRequests).set({ reviewed: true }).where(eq(serviceRequests.id, requestId));
    const [stats] = await tx
      .select({ average: sql<number>`coalesce(avg(${reviews.rating}), 0)`, total: count() })
      .from(reviews)
      .where(and(eq(reviews.craftsmanId, craftsmanId), eq(reviews.status, "published")));
    await tx
      .update(craftsmen)
      .set({
        ratingTenths: Math.round(Number(stats?.average ?? 0) * 10),
        reviewsCount: Number(stats?.total ?? 0),
      })
      .where(eq(craftsmen.id, craftsmanId));
  });

  await notifyCraftsman(craftsmanId, {
    title: "تقييم جديد على ملفك",
    body: `${user.name} قيّم الخدمة بـ ${rating} من 5 نجوم.`,
    link: "/dashboard/reviews",
    type: "review",
  }).catch(() => undefined);
  await notifyPlatform({
    title: "تقييم جديد على المنصة",
    body: `${user.name} قيّم خدمة ${request.trackingCode} بـ ${rating} من 5 نجوم.`,
    link: "/dashboard/reviews",
    type: "review",
  }).catch(() => undefined);

  revalidatePath("/account");
  revalidatePath("/track");
  revalidatePath("/craftsmen");
  updateTag("reviews");
  updateTag("directory");
  return { ok: true };
}

export async function submitReview(_prev: PublicState, formData: FormData): Promise<PublicState> {
  const user = await getCurrentUser();
  if (!user || normalizeRole(user.role) !== "customer") {
    return { error: "سجّل الدخول بحساب عميل لتقييم الحرفي." };
  }

  const craftsmanId = Number(formData.get("craftsmanId"));
  const rating = Number(formData.get("rating"));
  const comment = sanitizeText(String(formData.get("comment") ?? ""), 1200);
  if (!craftsmanId) return { error: "الطلب غير صحيح." };
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { error: "اختار تقييمًا من نجمة إلى خمس نجوم." };
  if (comment.length < 8) return { error: "اكتب رأيك في سطرين على الأقل." };
  if (!rateLimit(await visitorKeyIp(`review:${user.id}`), 3, 60_000)) {
    return { error: "حاول تاني بعد دقيقة." };
  }

  const [craftsman] = await db
    .select({ id: craftsmen.id, status: craftsmen.status, name: craftsmen.name })
    .from(craftsmen)
    .where(eq(craftsmen.id, craftsmanId))
    .limit(1);
  if (!craftsman || craftsman.status !== "active") return { error: "ملف الحرفي غير متاح للتقييم." };

  const [existingReview] = await db
    .select({ id: reviews.id })
    .from(reviews)
    .where(
      and(
        eq(reviews.craftsmanId, craftsmanId),
        eq(reviews.authorUserId, user.id),
        isNull(reviews.requestId),
      ),
    )
    .limit(1);
  if (existingReview) return { error: "سبق وأضفت تقييمًا لهذا الحرفي من حسابك." };

  await db.insert(reviews).values({
    craftsmanId,
    authorUserId: user.id,
    authorName: user.name,
    rating,
    comment,
    status: "published",
  });

  const [stats] = await db
    .select({ average: sql<number>`coalesce(avg(${reviews.rating}), 0)`, total: count() })
    .from(reviews)
    .where(and(eq(reviews.craftsmanId, craftsmanId), eq(reviews.status, "published")));
  await db
    .update(craftsmen)
    .set({
      ratingTenths: Math.round(Number(stats?.average ?? 0) * 10),
      reviewsCount: Number(stats?.total ?? 0),
    })
    .where(eq(craftsmen.id, craftsmanId));

  await notifyCraftsman(craftsmanId, {
    title: "تقييم جديد على ملفك",
    body: `${user.name} قيّمك بـ ${rating} من 5 نجوم.`,
    link: "/dashboard/reviews",
    type: "review",
  }).catch(() => undefined);
  await notifyPlatform({
    title: "تقييم جديد على المنصة",
    body: `${user.name} قيّم ${craftsman.name} بـ ${rating} من 5 نجوم.`,
    link: "/dashboard/reviews",
    type: "review",
  }).catch(() => undefined);

  revalidatePath("/craftsmen");
  revalidatePath(`/craftsmen/${craftsmanId}`);
  updateTag("reviews");
  updateTag("directory");
  return { ok: true };
}

export async function submitReportAction(
  _prev: PublicState,
  formData: FormData,
): Promise<PublicState> {
  const targetType = String(formData.get("targetType") ?? "craftsman");
  const targetId = Number(formData.get("targetId"));
  const craftsmanId = Number(formData.get("craftsmanId") || 0) || null;
  const reporterName = String(formData.get("reporterName") ?? "").trim();
  const reporterPhone = String(formData.get("reporterPhone") ?? "").trim();
  const reason = String(formData.get("reason") ?? "").trim();
  const details = String(formData.get("details") ?? "").trim();

  if (!targetId || !reporterName || !reason) {
    return { error: "اكتب اسمك وسبب البلاغ." };
  }
  if (!rateLimit(await visitorKeyIp("report"), 3, 60_000)) {
    return { error: "أرسلت بلاغات كتير، حاول بعد شوية." };
  }

  const user = await getCurrentUser();
  await db.insert(reports).values({
    targetType,
    targetId,
    craftsmanId,
    reporterUserId: user?.id ?? null,
    reporterName,
    reporterPhone,
    reason,
    details,
    status: "open",
  });
  await notifyPlatform({
    title: "بلاغ جديد يحتاج مراجعة",
    body: `${sanitizeText(reporterName, 80)}: ${sanitizeText(reason, 120)}`,
    link: "/dashboard/reports",
    type: "report",
  }).catch(() => undefined);

  revalidatePath("/dashboard/reports");
  return { ok: true };
}

export async function toggleFavorite(
  _prev: PublicState,
  formData: FormData,
): Promise<PublicState> {
  const craftsmanId = Number(formData.get("craftsmanId"));
  const visitorKey = String(formData.get("visitorKey") ?? "").trim();
  if (!craftsmanId || !visitorKey) return { error: "الطلب غير صحيح." };
  if (!rateLimit(safeVisitorKey(formData, "fav"), 25, 60_000)) {
    return { error: "محاولات كتيرة، حاول تاني بعد شوية." };
  }

  const user = await getCurrentUser();

  const existing = await db
    .select({ id: favorites.id })
    .from(favorites)
    .where(and(eq(favorites.craftsmanId, craftsmanId), eq(favorites.visitorKey, visitorKey)))
    .limit(1);

  if (existing.length) {
    await db.delete(favorites).where(eq(favorites.id, existing[0].id));
  } else {
    await db.insert(favorites).values({
      craftsmanId,
      visitorKey,
      userId: user?.id ?? null,
    });
  }

  const rows = await db
    .select({ value: count() })
    .from(favorites)
    .where(eq(favorites.craftsmanId, craftsmanId));

  revalidatePath("/account");
  revalidatePath("/favorites");
  return { ok: true, count: Number(rows[0]?.value ?? 0) };
}

export async function markNotificationsReadAction() {
  const user = await getCurrentUser();
  if (!user) return;
  await db
    .update(notifications)
    .set({ isRead: true })
    .where(eq(notifications.userId, user.id));
  revalidatePath("/account");
  revalidatePath("/dashboard");
}

export async function trackAdClickAction(adId: number) {
  if (!adId) return;
  if (!rateLimit(await visitorKeyIp(`ad:${adId}`), 5, 60_000)) return;
  await db
    .update(ads)
    .set({ clicks: sql`${ads.clicks} + 1` })
    .where(eq(ads.id, adId));
}
