"use server";

import { and, eq, or, inArray } from "drizzle-orm";
import { pushNotificationRows } from "@/lib/push";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import {
  craftsmen,
  notifications,
  serviceRequests,
  services,
} from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { canAccess } from "@/lib/guard";
import { randomBytes } from "node:crypto";
import { workspaceUserIdFor, requirePermission } from "@/lib/guard";
import { rateLimit } from "@/lib/rate-limit";
import { sanitizeText } from "@/lib/security";

const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();
const num = (fd: FormData, key: string, fallback = 0) => {
  const v = Number(fd.get(key));
  return Number.isFinite(v) ? v : fallback;
};

/* ------------------- craftsman location & service range -------------- */

export async function updateLocationAction(formData: FormData) {
  const { user } = await requirePermission("profile.edit");
  if (!rateLimit(`loc:${user.id}`, 10, 60_000)) return;
  const consent = formData.get("locationConsent") === "on";
  const showOnMap = formData.get("showOnMap") === "on";
  const lat = num(formData, "lat", 30.0444);
  const lng = num(formData, "lng", 31.2357);
  const radius = Math.min(
    100,
    Math.max(1, num(formData, "serviceRadiusKm", 25)),
  );
  const cities = formData.getAll("serviceCities").map(String).filter(Boolean);
  const areas = sanitizeText(str(formData, "serviceAreas"), 400)
    .split(/[,\n،]+/)
    .map((a) => a.trim())
    .filter(Boolean)
    .slice(0, 30);

  await db
    .update(craftsmen)
    .set({
      locationConsent: consent,
      showOnMap: consent ? showOnMap : false,
      lat: Math.round(lat * 10000) / 10000,
      lng: Math.round(lng * 10000) / 10000,
      serviceRadiusKm: radius,
      serviceCities: cities,
      serviceAreas: areas,
    })
    .where(eq(craftsmen.userId, await workspaceUserIdFor(user.id)));

  revalidatePath("/dashboard/profile");
  revalidatePath("/nearby");
  revalidateTag("directory", "max");
}

export async function toggleHolidayAction(formData: FormData) {
  const { user } = await requirePermission("profile.edit");
  if (!rateLimit(`holiday:${user.id}`, 40, 60_000)) return;
  const date = str(formData, "date");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
  const [row] = await db
    .select({ id: craftsmen.id, holidays: craftsmen.holidays })
    .from(craftsmen)
    .where(eq(craftsmen.userId, await workspaceUserIdFor(user.id)))
    .limit(1);
  if (!row) return;
  const holidays = row.holidays.includes(date)
    ? row.holidays.filter((d) => d !== date)
    : [...row.holidays, date];
  await db.update(craftsmen).set({ holidays }).where(eq(craftsmen.id, row.id));
  revalidatePath("/dashboard/calendar");
  revalidateTag("directory", { expire: 0 });
}

/* ------------------- service discounts & warranty -------------------- */

export async function updateServiceMetaAction(formData: FormData) {
  const { user } = await requirePermission("services.edit");
  if (!rateLimit(`svcmeta:${user.id}`, 30, 60_000)) return;
  const id = num(formData, "id");
  await db
    .update(services)
    .set({
      price: Math.max(0, num(formData, "price", 0)),
      discountPercent: Math.min(
        90,
        Math.max(0, num(formData, "discountPercent", 0)),
      ),
      warrantyMonths: Math.min(
        60,
        Math.max(0, num(formData, "warrantyMonths", 0)),
      ),
    })
    .where(
      and(
        eq(services.id, id),
        inArray(
          services.craftsmanId,
          db
            .select({ id: craftsmen.id })
            .from(craftsmen)
            .where(eq(craftsmen.userId, await workspaceUserIdFor(user.id))),
        ),
      ),
    );
  revalidatePath("/dashboard/profile");
  revalidateTag("directory", "max");
}

/* ------------------- reorder a previous service ---------------------- */

export async function reorderRequestAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!rateLimit(`reorder:${user?.id ?? "anon"}`, 5, 60_000)) return;
  const requestId = num(formData, "requestId");
  const phone = str(formData, "phone");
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

  const trackingCode = `HRF-${randomBytes(5).toString("hex").toUpperCase()}`;
  await db.insert(serviceRequests).values({
    trackingCode,
    customerUserId: req.customerUserId,
    customerName: req.customerName,
    customerPhone: req.customerPhone,
    title: req.title,
    craft: req.craft,
    city: req.city,
    area: req.area,
    description: req.description,
    budgetMin: req.budgetMin,
    budgetMax: req.budgetMax,
    preferredDate: req.preferredDate,
    attachments: req.attachments,
    isGroup: req.isGroup,
    groupCount: req.groupCount,
    status: "open",
  });

  const matching = await db
    .select({ userId: craftsmen.userId })
    .from(craftsmen)
    .where(
      and(
        eq(craftsmen.craft, req.craft),
        eq(craftsmen.city, req.city),
        eq(craftsmen.status, "active"),
      ),
    )
    .limit(8);
  const notifs = matching
    .filter((m) => m.userId)
    .map((m) => ({
      userId: m.userId!,
      title: `إعادة طلب خدمة في ${req.craft} — ${req.city}`,
      body: `${req.title} — عميل سابق أعاد نشر الطلب.`,
      link: "/dashboard/market",
      type: "request",
      isRead: false,
    }));
  if (notifs.length) pushNotificationRows(
await db.insert(notifications).values(notifs).returning({ userId: notifications.userId, title: notifications.title, body: notifications.body, link: notifications.link, type: notifications.type }),
);

  revalidatePath("/account");
  revalidatePath("/requests");
  revalidateTag("requests", "max");
  redirect(
    `/track?code=${trackingCode}&phone=${encodeURIComponent(req.customerPhone)}`,
  );
}

/* ------------------- suspicious review flag (admin) ------------------ */

export async function hideSuspiciousReviewsAction(formData: FormData) {
  await requirePermission("reviews.moderate");
  const author = str(formData, "author");
  if (!author) return;
  const { reviews } = await import("@/db/schema");
  await db
    .update(reviews)
    .set({ status: "hidden" })
    .where(eq(reviews.authorName, author));
  revalidatePath("/dashboard/analytics");
  revalidatePath("/dashboard/reviews");
  revalidateTag("reviews", "max");
}

export async function findRequestsByPhone(phone: string) {
  const rows = await db
    .select({ id: serviceRequests.id })
    .from(serviceRequests)
    .where(or(eq(serviceRequests.customerPhone, phone)))
    .limit(1);
  return rows.length > 0;
}
