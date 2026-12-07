"use server";

import { and, count, eq, sql } from "drizzle-orm";
import { pushNotificationRows } from "@/lib/push";
import { forgetNotifications } from "@/lib/notif-cache";
import { headers } from "next/headers";
import { revalidatePath, revalidateTag } from "next/cache";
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
import { notifyPlatformTeam, notifyUser } from "@/lib/notify";
import { canAccess } from "@/lib/guard";
import { randomBytes } from "node:crypto";
import {
  currentAttachmentExpiry,
  purgeExpiredAttachments,
} from "@/lib/maintenance";
import { rateLimit } from "@/lib/rate-limit";
import { sanitizeText } from "@/lib/security";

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
      .filter(
        (item): item is string =>
          typeof item === "string" &&
          (item.startsWith("data:image/") || item.startsWith("/images/")),
      )
      .slice(0, 4);
  } catch {
    return [];
  }
}

export type PublicState = {
  saved?: boolean;
  ok?: boolean;
  error?: string;
  count?: number;
  trackingCode?: string;
  needsLogin?: boolean;
};

export async function submitLead(
  _prev: PublicState,
  formData: FormData,
): Promise<PublicState> {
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

  const user = await getCurrentUser();
  const trackingCode = `DIR-${randomBytes(5).toString("hex").toUpperCase()}`;

  const [target] = await db
    .select({
      userId: craftsmen.userId,
      name: craftsmen.name,
      craft: craftsmen.craft,
    })
    .from(craftsmen)
    .where(and(eq(craftsmen.id, craftsmanId), eq(craftsmen.status, "active")))
    .limit(1);

  if (!target) return { error: "هذا الملف غير متاح لاستقبال طلبات الآن." };
  await db.insert(leads).values({
    craftsmanId,
    customerUserId: user?.id ?? null,
    trackingCode,
    name: sanitizeText(name, 80),
    phone: sanitizeText(phone, 20),
    area: sanitizeText(area, 80),
    preferredDate: sanitizeText(preferredDate, 60),
    message: sanitizeText(message, 1500),
    attachments,
    attachmentsExpireAt: attachments.length
      ? await currentAttachmentExpiry()
      : null,
    serviceId: serviceId || null,
    source: String(formData.get("source") ?? "profile"),
    status: "new",
  });

  if (target?.userId) {
    pushNotificationRows(
await db.insert(notifications).values({
      userId: target.userId,
      title: `طلب خدمة مباشر جديد من ${name}`,
      body: message ? message.slice(0, 80) : `تواصل مع العميل على ${phone}`,
      link: "/dashboard/leads",
      type: "request",
      isRead: false,
    }).returning({ userId: notifications.userId, title: notifications.title, body: notifications.body, link: notifications.link, type: notifications.type }),
);
  }

  // The platform owner / team sees every new client request too.
  await notifyPlatformTeam({
    permission: "requests.manage",
    type: "request",
    title: `طلب مباشر جديد عند ${target?.name ?? "حرفي"}`,
    body: `${name} — ${target?.craft ?? ""} • ${phone}`,
    link: "/dashboard/requests#direct-leads",
  });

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
  const groupCount = Math.min(
    50,
    Math.max(1, Number(formData.get("groupCount") || 1)),
  );
  const attachments = parseAttachments(formData.get("attachments"));

  if (!customerName || !customerPhone || !title || !craft || !city) {
    return {
      error:
        "كمّل الحقول الأساسية (الاسم، الموبايل، عنوان الطلب، التخصص، المحافظة).",
    };
  }
  if (!rateLimit(await visitorKeyIp("sreq"), 4, 60_000)) {
    return { error: "أرسلت طلبات كتير في دقيقة، حاول تاني بعد شوية." };
  }
  void purgeExpiredAttachments();

  const user = await getCurrentUser();
  // Requests are public (the whole market sees them), so they require a real account:
  // no anonymous posting, and every request stays tied to the person who published it.
  if (!user) {
    return {
      error:
        "لازم تسجّل الدخول عشان تنشر طلب — الطلبات بتظهر لكل زوار الموقع ولازم تكون مرتبطة بحسابك.",
    };
  }
  const trackingCode = `HRF-${randomBytes(5).toString("hex").toUpperCase()}`;

  await db.insert(serviceRequests).values({
    trackingCode,
    customerUserId: user.id,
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
    attachmentsExpireAt: attachments.length
      ? await currentAttachmentExpiry()
      : null,
    status: "open",
  });

  // Notify matching active craftsmen; urgent requests reach available-now craftsmen first
  const matchingRows = await db
    .select({ userId: craftsmen.userId, availability: craftsmen.availability })
    .from(craftsmen)
    .where(
      and(
        eq(craftsmen.craft, craft),
        eq(craftsmen.city, city),
        eq(craftsmen.status, "active"),
      ),
    )
    .limit(12);
  const matching = isUrgent
    ? matchingRows.filter((m) => m.availability?.availableNow !== false)
    : matchingRows;

  const notifValues = matching
    .filter((m) => Boolean(m.userId))
    .map((m) => ({
      userId: m.userId!,
      title: isUrgent
        ? `⚡ طلب عاجل في ${craft} — ${city}`
        : `طلب خدمة جديد في ${craft} — ${city}`,
      body: `${title} — تقدر تقدّم عرض سعر دلوقتي.`,
      link: "/dashboard/market",
      type: "request",
      isRead: false,
    }));

  if (notifValues.length) {
    pushNotificationRows(
await db.insert(notifications).values(notifValues).returning({ userId: notifications.userId, title: notifications.title, body: notifications.body, link: notifications.link, type: notifications.type }),
);
  }

  // The platform owner / team sees every new marketplace request too.
  await notifyPlatformTeam({
    permission: "requests.manage",
    type: "request",
    title: isUrgent
      ? `طلب سوق عاجل جديد — ${craft}`
      : `طلب سوق جديد — ${craft}`,
    body: `${title} • ${customerName} • ${city}`,
    link: "/dashboard/requests",
  });

  revalidatePath("/requests");
  revalidatePath("/account");
  revalidatePath("/dashboard/market");
  revalidateTag("requests", "max");
  return { ok: true, trackingCode };
}

export async function acceptQuoteAction(formData: FormData) {
  const user = await getCurrentUser();
  if (
    !rateLimit(
      `accept:${user?.id ?? String(formData.get("phone") ?? "anon")}`,
      10,
      60_000,
    )
  )
    return;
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
    (user &&
      (user.id === req.customerUserId ||
        (await canAccess("requests.manage")).allowed)) ||
    (!req.customerUserId &&
      phone &&
      phone === req.customerPhone &&
      String(formData.get("trackingCode") ?? "") === req.trackingCode);
  if (!authorized) return;

  const [chosen] = await db
    .select()
    .from(quotes)
    .where(eq(quotes.id, quoteId))
    .limit(1);
  if (!chosen || chosen.requestId !== requestId) return;

  const bookingDay = String(formData.get("bookingDay") ?? "").trim();
  const bookingTime = String(formData.get("bookingTime") ?? "").trim();
  const bookingAt =
    /^\d{4}-\d{2}-\d{2}$/.test(bookingDay) && /^\d{2}:\d{2}$/.test(bookingTime)
      ? `${bookingDay} ${bookingTime}`
      : "";

  await db
    .update(quotes)
    .set({ status: "rejected" })
    .where(eq(quotes.requestId, requestId));
  await db
    .update(quotes)
    .set({ status: "accepted" })
    .where(eq(quotes.id, quoteId));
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
    pushNotificationRows(
await db.insert(notifications).values({
      userId: craftsman.userId,
      title: `تم قبول عرضك على الطلب ${req.trackingCode}!`,
      body: `العميل ${req.customerName} وافق على عرضك بقيمة ${chosen.price} ج.م${bookingAt ? ` وحجز موعد ${bookingAt}` : ""}. تواصل معاه على ${req.customerPhone}`,
      link: "/dashboard/market",
      type: "status",
      isRead: false,
    }).returning({ userId: notifications.userId, title: notifications.title, body: notifications.body, link: notifications.link, type: notifications.type }),
);
  }

  await notifyPlatformTeam({
    permission: "requests.manage",
    type: "status",
    title: "تحديث على طلب خدمة",
    body: req.title,
    link: "/dashboard/requests",
  });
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

  if (!requestId || !["in_progress", "completed", "cancelled"].includes(status))
    return;

  const [req] = await db
    .select()
    .from(serviceRequests)
    .where(eq(serviceRequests.id, requestId))
    .limit(1);
  if (!req) return;

  const authorized =
    (user &&
      (user.id === req.customerUserId ||
        (await canAccess("requests.manage")).allowed)) ||
    (!req.customerUserId &&
      phone &&
      phone === req.customerPhone &&
      String(formData.get("trackingCode") ?? "") === req.trackingCode);
  if (!authorized) return;

  await db
    .update(serviceRequests)
    .set({ status })
    .where(eq(serviceRequests.id, requestId));

  if (
    status === "completed" &&
    req.assignedCraftsmanId &&
    req.status !== "completed"
  ) {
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
      pushNotificationRows(
await db.insert(notifications).values({
        userId: craftsman.userId,
        title: `تم تأكيد انتهاء الطلب ${req.trackingCode}`,
        body: `العميل ${req.customerName} أكد إتمام الخدمة بنجاح.`,
        link: "/dashboard/market",
        type: "status",
        isRead: false,
      }).returning({ userId: notifications.userId, title: notifications.title, body: notifications.body, link: notifications.link, type: notifications.type }),
);
    }
  }

  await notifyPlatformTeam({
    permission: "requests.manage",
    type: "status",
    title: "تحديث على طلب خدمة",
    body: req.title,
    link: "/dashboard/requests",
  });
  revalidatePath("/account");
  revalidatePath("/track");
  revalidatePath("/dashboard/market");
  revalidateTag("requests", "max");
  revalidateTag("directory", "max");
}

async function publishReview(
  data: FormData,
  completedJob: boolean,
): Promise<PublicState> {
  const user = await getCurrentUser();
  if (!user)
    return { error: "سجّل الدخول أولاً لإضافة تقييمك.", needsLogin: true };
  const craftsmanId = Number(data.get("craftsmanId")),
    rating = Number(data.get("rating"));
  const comment = sanitizeText(String(data.get("comment") || ""), 1500).trim();
  if (
    !Number.isSafeInteger(craftsmanId) ||
    craftsmanId < 1 ||
    !Number.isInteger(rating) ||
    rating < 1 ||
    rating > 5 ||
    comment.length < 8
  )
    return { error: "اختار تقييم من ١ إلى ٥ واكتب رأيك في جملة واضحة." };
  if (!rateLimit(`review:${user.id}`, 4, 60_000))
    return { error: "انتظر دقيقة قبل إرسال تقييم آخر." };
  const result = await db.transaction(async (tx) => {
    const [target] = await tx
      .select({
        id: craftsmen.id,
        userId: craftsmen.userId,
        name: craftsmen.name,
      })
      .from(craftsmen)
      .where(and(eq(craftsmen.id, craftsmanId), eq(craftsmen.status, "active")))
      .limit(1)
      .for("update");
    if (!target || target.userId === user.id)
      return { error: "لا يمكن تقييم هذا الملف." };
    let requestId: number | null = null;
    if (completedJob) {
      requestId = Number(data.get("requestId"));
      if (!Number.isSafeInteger(requestId) || requestId < 1)
        return { error: "طلب غير صحيح." };
      const updated = await tx
        .update(serviceRequests)
        .set({ reviewed: true })
        .where(
          and(
            eq(serviceRequests.id, requestId),
            eq(serviceRequests.customerUserId, user.id),
            eq(serviceRequests.assignedCraftsmanId, target.id),
            eq(serviceRequests.reviewed, false),
            eq(serviceRequests.status, "completed"),
          ),
        )
        .returning({ id: serviceRequests.id });
      if (!updated.length)
        return { error: "التقييم متاح لصاحب الطلب المكتمل مرة واحدة فقط." };
    }
    await tx
      .insert(reviews)
      .values({
        craftsmanId,
        requestId,
        authorUserId: user.id,
        authorName: user.name,
        rating,
        comment,
        verifiedJob: completedJob,
        status: "published",
      });
    const [stats] = await tx
      .select({ avg: sql<number>`avg(${reviews.rating})`, total: count() })
      .from(reviews)
      .where(
        and(
          eq(reviews.craftsmanId, craftsmanId),
          eq(reviews.status, "published"),
        ),
      );
    await tx
      .update(craftsmen)
      .set({
        ratingTenths: Math.round(Number(stats.avg) * 10),
        reviewsCount: Number(stats.total),
      })
      .where(eq(craftsmen.id, craftsmanId));
    await notifyUser(
      target.userId,
      {
        type: "review",
        title: `تقييم جديد من ${user.name}`,
        body: `${rating}/5 — ${comment.slice(0, 90)}`,
        link: "/dashboard/reviews",
      },
      tx,
    );
    await notifyPlatformTeam(
      {
        permission: "reviews.moderate",
        type: "review",
        title: `تقييم جديد على ${target.name}`,
        body: `${user.name} — ${rating}/5`,
        link: "/dashboard/reviews",
      },
      tx,
    );
    return { ok: true };
  });
  if (result.ok) {
    revalidatePath("/dashboard/reviews");
    revalidatePath("/account");
    revalidatePath("/track");
    revalidateTag("directory", { expire: 0 });
    revalidateTag("reviews", { expire: 0 });
  }
  return result;
}
export async function submitJobReviewAction(
  _prev: PublicState,
  data: FormData,
) {
  return publishReview(data, true);
}
export async function submitReview(_prev: PublicState, data: FormData) {
  return publishReview(data, false);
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

  revalidatePath("/dashboard/reports");
  await notifyPlatformTeam({
    permission: "reports.manage",
    type: "report",
    title: "بلاغ جديد للمراجعة",
    body: reason.slice(0, 100),
    link: "/dashboard/reports",
  });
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
    .where(
      and(
        eq(favorites.craftsmanId, craftsmanId),
        eq(favorites.visitorKey, visitorKey),
      ),
    )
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
  return { ok: true, saved:!existing.length, count: Number(rows[0]?.value ?? 0) };
}

export async function markNotificationsReadAction() {
  const user = await getCurrentUser();
  if (!user) return;
  await db
    .update(notifications)
    .set({ isRead: true })
    .where(eq(notifications.userId, user.id));
  forgetNotifications(user.id);
  revalidatePath("/notifications");
  revalidatePath("/account");
  revalidatePath("/dashboard");
}

export async function trackAdClickAction(adId: number) {
  // public endpoint: accept a positive integer only (anything else is a forged call)
  if (!Number.isInteger(adId) || adId < 1 || adId > 2_147_483_647) return;
  if (!rateLimit(await visitorKeyIp(`ad:${adId}`), 5, 60_000)) return;
  await db
    .update(ads)
    .set({ clicks: sql`${ads.clicks} + 1` })
    .where(eq(ads.id, adId));
}
