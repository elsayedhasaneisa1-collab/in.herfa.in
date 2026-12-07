"use server";

import { randomBytes, createHash } from "node:crypto";
import { pushNotificationRows } from "@/lib/push";
import { and, eq, sql, inArray } from "drizzle-orm";
import { revalidatePath, revalidateTag } from "next/cache";
import { db } from "@/db";
import {
  ads,
  cardDesigns,
  craftsmen,
  DEFAULT_AVAILABILITY,
  gallery,
  leads,
  locations,
  notifications,
  plans,
  quotes,
  reports,
  reviews,
  serviceRequests,
  services,
  sessions,
  siteSettings,
  specialties,
  staff,
  subscriptions,
  teamInvites,
  users,
  verificationRequests,
} from "@/db/schema";
import { hashPassword, isValidEmail, normalizeEmail, forgetUserSessions } from "@/lib/auth";
import { notifyPlatformTeam, notifyUser } from "@/lib/notify";
import { cityCoords } from "@/lib/design";
import {
  requireTeamManager,
  workspaceUserIdFor,
  requireOwner,
  requirePermission,
} from "@/lib/guard";
import {
  DELEGABLE_WORKSPACE_KEYS,
  roleDefaults,
  sanitizeGrantedPermissions,
} from "@/lib/permissions";
import { logAdminAction } from "@/lib/audit";
import { getCraftsmanByUserId } from "@/lib/data";
import { rateLimit } from "@/lib/rate-limit";
import { isSafeMediaUrl, isSafeYoutubeUrl, sanitizeText, isSafeVideoUrl } from "@/lib/security";
import { DEFAULT_SETTINGS, type SiteSettings } from "@/lib/settings";
import { slugify } from "@/lib/utils";

const str = (formData: FormData, key: string) =>
  String(formData.get(key) ?? "").trim();
const num = (formData: FormData, key: string, fallback = 0) => {
  const value = Number(formData.get(key));
  return Number.isFinite(value) ? value : fallback;
};
const bool = (formData: FormData, key: string) =>
  formData.get(key) === "on" || formData.get(key) === "true";

/* ----------------------------- profile & availability -------------- */

export async function resubmitCraftsmanReviewAction(data: FormData) {
  const { getCurrentUser } = await import("@/lib/auth");
  const user = await getCurrentUser();
  if (
    user?.role !== "craftsman" ||
    !rateLimit(`resubmit:${user.id}`, 3, 3600000)
  )
    return;
  const details = sanitizeText(str(data, "description"), 1000);
  if (details.length < 8) return;
  const [profile] = await db
    .update(craftsmen)
    .set({ status: "pending", description: details })
    .where(and(eq(craftsmen.userId, user.id), eq(craftsmen.status, "rejected")))
    .returning({ name: craftsmen.name });
  if (!profile) return;
  await notifyPlatformTeam({
    permission: "accounts.activate",
    type: "account",
    title: "طلب حساب أُعيد للمراجعة",
    body: profile.name,
    link: "/dashboard/activations",
  });
  revalidatePath("/dashboard");
}

/**
 * Cover video is a plan entitlement: the value is kept only when the craftsman's plan
 * grants `coverVideo` AND the URL is a real, safe video file. Anything else stores "".
 */
/**
 * Custom avatars are a paid-plan perk. Free plans (and accounts with no plan) fall back to the
 * generated craft portrait, so a plan downgrade cannot keep a paid perk alive.
 */
async function allowedCustomAvatar(userId: number, raw: string): Promise<string> {
  const value = String(raw ?? "").trim();
  if (!value) return "";
  if (!isSafeMediaUrl(value)) return "";
  if (value.startsWith("/images/avatars/")) return value; // our own brand portrait
  const workspaceId = await workspaceUserIdFor(userId);
  if (workspaceId < 1) return "";
  const row = await getCraftsmanByUserId(workspaceId);
  return row?.planPrice && row.planPrice > 0 ? value.slice(0, 500) : "";
}

async function allowedCoverVideo(userId: number, raw: string): Promise<string> {
  const value = String(raw ?? "").trim();
  if (!value) return "";
  if (!isSafeVideoUrl(value)) return "";
  const workspaceId = await workspaceUserIdFor(userId);
  if (workspaceId < 1) return "";
  const row = await getCraftsmanByUserId(workspaceId);
  return row?.planCoverVideo ? value.slice(0, 500) : "";
}

export async function updateProfileAction(formData: FormData) {
  const { user } = await requirePermission("profile.edit");
  const slug = str(formData, "slug");
  const city = str(formData, "city");
  const coords = cityCoords(city);

  const days = formData.getAll("availDays").map(String).filter(Boolean);
  const availability = {
    days: days.length ? days : DEFAULT_AVAILABILITY.days,
    from: str(formData, "availFrom") || DEFAULT_AVAILABILITY.from,
    to: str(formData, "availTo") || DEFAULT_AVAILABILITY.to,
    availableNow: bool(formData, "availableNow"),
    emergency24h: bool(formData, "emergency24h"),
    note: str(formData, "availNote"),
  };

  const values = {
    name: str(formData, "name"),
    craft: str(formData, "craft"),
    city,
    area: str(formData, "area"),
    /** optional detailed description of the place */
    placeDetails: sanitizeText(str(formData, "placeDetails"), 300),
    lat: coords.lat,
    lng: coords.lng,
    phone: str(formData, "phone"),
    whatsapp: str(formData, "whatsapp"),
    bio: str(formData, "bio"),
    description: str(formData, "description"),
    yearsExperience: num(formData, "yearsExperience", 1),
    priceFrom: num(formData, "priceFrom", 0),
    accountType:
      str(formData, "accountType") === "company" ? "company" : "individual",
    availability,
    // media URLs are validated before they are stored (no data:/javascript:/open-redirect hosts)
    // A custom profile picture is a paid-plan perk: free plans keep the brand portrait for
    // their craft. The value is dropped server-side, not merely hidden in the form.
    avatarUrl: (await allowedCustomAvatar(user.id, str(formData, "avatarUrl"))),
    coverUrl: isSafeMediaUrl(str(formData, "coverUrl")) ? str(formData, "coverUrl").slice(0, 500) : "",
    /** ambient cover video: only when the subscription plan grants it, and only a real video file */
    coverVideoUrl: await allowedCoverVideo(user.id, str(formData, "coverVideoUrl")),
  };

  if (slug && slug !== "new") {
    await db
      .update(craftsmen)
      .set({ ...values, slug: slugify(slug) })
      .where(eq(craftsmen.userId, await workspaceUserIdFor(user.id)));
  } else {
    const base = slugify(values.name) || "harfa";
    await db
      .update(craftsmen)
      .set({
        ...values,
        slug: `${base}-${Math.random().toString(36).slice(2, 5)}`,
      })
      .where(eq(craftsmen.userId, await workspaceUserIdFor(user.id)));
  }

  if ((await workspaceUserIdFor(user.id)) === user.id) {
    await db
      .update(users)
      .set({ name: values.name, phone: values.phone, city, area: values.area })
      .where(eq(users.id, user.id));
  }

  await notifyPlatformTeam({
    type: "activity",
    title: "تحديث بيانات ملف حرفي",
    link: "/dashboard/craftsmen",
  });
  revalidatePath("/dashboard/profile");
  revalidatePath("/dashboard");
  revalidatePath("/craftsmen");
  revalidateTag("directory", { expire: 0 });
}

/* ----------------------------- gallery (photos + videos) ----------- */

export async function addGalleryItemAction(formData: FormData) {
  const { user } = await requirePermission("profile.edit");
  if (!rateLimit(`gallery:${user.id}`, 10, 60_000)) return;
  const [row] = await db
    .select({ craftsman: craftsmen, plan: plans })
    .from(craftsmen)
    .leftJoin(plans, eq(plans.id, craftsmen.planId))
    .where(eq(craftsmen.userId, await workspaceUserIdFor(user.id)))
    .limit(1);
  if (!row) return;

  const mediaType = str(formData, "mediaType") === "video" ? "video" : "image";
  const url = str(formData, "url");
  if (!url) return;

  // Plan limits: photos & videos counts
  const existing = await db
    .select({ mediaType: gallery.mediaType })
    .from(gallery)
    .where(eq(gallery.craftsmanId, row.craftsman.id));
  const photos = existing.filter((g) => g.mediaType !== "video").length;
  const videos = existing.filter((g) => g.mediaType === "video").length;
  const maxPhotos = row.plan?.maxPhotos ?? 3;
  const maxVideos = row.plan?.maxVideos ?? 2;
  if (mediaType === "video" && videos >= maxVideos) return;
  if (mediaType !== "video" && photos >= maxPhotos) return;

  // Videos: only real YouTube links; images: safe media URLs only
  if (mediaType === "video") {
    if (!isSafeYoutubeUrl(url)) return;
  } else if (!isSafeMediaUrl(url)) {
    return;
  }
  const beforeUrl = str(formData, "beforeUrl");
  if (beforeUrl && !isSafeMediaUrl(beforeUrl)) return;

  await db.insert(gallery).values({
    craftsmanId: row.craftsman.id,
    mediaType,
    url,
    beforeUrl: mediaType === "video" ? "" : beforeUrl,
    caption: sanitizeText(str(formData, "caption"), 120),
    sortOrder: num(formData, "sortOrder", 0),
  });

  await notifyPlatformTeam({
    type: "activity",
    title: "إضافة عمل جديد للمعرض",
    link: "/dashboard/craftsmen",
  });
  revalidatePath("/dashboard/profile");
  revalidatePath("/craftsmen");
  revalidateTag("directory", { expire: 0 });
}

export async function deleteGalleryItemAction(formData: FormData) {
  const { user } = await requirePermission("profile.edit");
  await db.delete(gallery).where(
    and(
      eq(gallery.id, num(formData, "id")),
      inArray(
        gallery.craftsmanId,
        db
          .select({ id: craftsmen.id })
          .from(craftsmen)
          .where(eq(craftsmen.userId, await workspaceUserIdFor(user.id))),
      ),
    ),
  );
  revalidatePath("/dashboard/profile");
  revalidatePath("/craftsmen");
  revalidateTag("directory", { expire: 0 });
}

/* ----------------------------- verification request ---------------- */

export async function submitVerificationAction(formData: FormData) {
  const { user } = await requirePermission("profile.edit");
  if (!rateLimit(`verif:${user.id}`, 3, 3_600_000)) return;
  const [craftsman] = await db
    .select({ id: craftsmen.id, name: craftsmen.name })
    .from(craftsmen)
    .where(eq(craftsmen.userId, await workspaceUserIdFor(user.id)))
    .limit(1);
  if (!craftsman) return;

  const fullName = str(formData, "fullName") || craftsman.name;
  const idNumberLast4 = str(formData, "idNumberLast4");
  const documentImage = str(formData, "documentImage");
  const workImage = str(formData, "workImage");
  const notes = str(formData, "notes");

  await db.insert(verificationRequests).values({
    craftsmanId: craftsman.id,
    fullName,
    idNumberLast4,
    documentImage,
    workImage,
    notes,
    status: "pending",
  });

  await notifyPlatformTeam({
    permission: "verifications.manage",
    type: "verification",
    title: "طلب توثيق هوية جديد",
    body: craftsman.name,
    link: "/dashboard/verifications",
  });
  revalidatePath("/dashboard/profile");
  revalidatePath("/dashboard/verifications");
}

/* ----------------------------- card ------------------------------- */

export async function saveCardAction(formData: FormData) {
  const { user } = await requirePermission("card.edit");
  const craftsman = await db
    .select({ id: craftsmen.id })
    .from(craftsmen)
    .where(eq(craftsmen.userId, await workspaceUserIdFor(user.id)))
    .limit(1);
  if (!craftsman[0]) return;

  const values = {
    template: str(formData, "template") || "atelier",
    bgStart: str(formData, "bgStart") || "#1b1611",
    bgEnd: str(formData, "bgEnd") || "#2e2418",
    accent: str(formData, "accent") || "#c8553d",
    textColor: str(formData, "textColor") || "#f7f2e8",
    font: str(formData, "font") || "reem",
    icon: str(formData, "icon") || "tools",
    pattern: str(formData, "pattern") || "dots",
    tagline: str(formData, "tagline"),
    showPhone: bool(formData, "showPhone"),
    showLocation: bool(formData, "showLocation"),
    showRating: bool(formData, "showRating"),
    updatedAt: new Date(),
  };

  const existing = await db
    .select({ id: cardDesigns.id })
    .from(cardDesigns)
    .where(eq(cardDesigns.craftsmanId, craftsman[0].id))
    .limit(1);

  if (existing.length) {
    await db
      .update(cardDesigns)
      .set(values)
      .where(eq(cardDesigns.id, existing[0].id));
  } else {
    await db
      .insert(cardDesigns)
      .values({ ...values, craftsmanId: craftsman[0].id });
  }

  await notifyPlatformTeam({
    type: "activity",
    title: "تحديث بطاقة حرفي",
    link: "/dashboard/craftsmen",
  });
  revalidatePath("/dashboard/card");
  revalidateTag("directory", { expire: 0 });
}

/* ----------------------------- services --------------------------- */

export async function addServiceAction(formData: FormData) {
  const { user } = await requirePermission("services.edit");
  if (!rateLimit(`svc:${user.id}`, 15, 60_000)) return;
  const craftsman = await db
    .select({ id: craftsmen.id, planId: craftsmen.planId })
    .from(craftsmen)
    .where(eq(craftsmen.userId, await workspaceUserIdFor(user.id)))
    .limit(1);
  if (!craftsman[0]) return;

  const [planRow] = craftsman[0].planId
    ? await db
        .select({ maxServices: plans.maxServices })
        .from(plans)
        .where(eq(plans.id, craftsman[0].planId))
        .limit(1)
    : [undefined];
  const countRows = await db
    .select({ value: sql`count(*)` })
    .from(services)
    .where(eq(services.craftsmanId, craftsman[0].id));
  if (Number(countRows[0]?.value ?? 0) >= (planRow?.maxServices ?? 3)) return;

  await db.insert(services).values({
    craftsmanId: craftsman[0].id,
    title: str(formData, "title"),
    description: str(formData, "description"),
    price: num(formData, "price", 0),
    unit: str(formData, "unit") || "للقطعة",
    duration: str(formData, "duration"),
    discountPercent: Math.min(
      90,
      Math.max(0, num(formData, "discountPercent", 0)),
    ),
    warrantyMonths: Math.min(
      60,
      Math.max(0, num(formData, "warrantyMonths", 0)),
    ),
    imageUrl: str(formData, "imageUrl"),
    sortOrder: num(formData, "sortOrder", 0),
  });

  await notifyPlatformTeam({
    type: "activity",
    title: "إضافة خدمة جديدة",
    link: "/dashboard/craftsmen",
  });
  revalidatePath("/dashboard/profile");
  revalidateTag("directory", { expire: 0 });
}

export async function deleteServiceAction(formData: FormData) {
  const { user } = await requirePermission("services.edit");
  await db.delete(services).where(
    and(
      eq(services.id, num(formData, "id")),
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
  revalidateTag("directory", { expire: 0 });
}

/* ----------------------------- leads & marketplace quotes --------- */

export async function updateLeadAction(formData: FormData) {
  const { user } = await requirePermission("leads.manage");
  const id = num(formData, "id");
  const status = str(formData, "status") || "new";
  const changed = await db
    .update(leads)
    .set({ status, handledBy: user.id })
    .where(
      and(
        eq(leads.id, id),
        inArray(
          leads.craftsmanId,
          db
            .select({ id: craftsmen.id })
            .from(craftsmen)
            .where(eq(craftsmen.userId, await workspaceUserIdFor(user.id))),
        ),
      ),
    )
    .returning({ id: leads.id });
  if (!changed.length) return;

  const [lead] = await db.select().from(leads).where(eq(leads.id, id)).limit(1);
  if (lead?.customerUserId) {
    const label =
      status === "contacted"
        ? "تم التواصل"
        : status === "done"
          ? "مكتمل"
          : "جديد";
    pushNotificationRows(
await db.insert(notifications).values({
      userId: lead.customerUserId,
      title: `تحديث حالة طلبك ${lead.trackingCode || ""}`,
      body: `أصبحت حالة طلبك الآن: ${label}`,
      link: "/account",
      type: "status",
      isRead: false,
    }).returning({ userId: notifications.userId, title: notifications.title, body: notifications.body, link: notifications.link, type: notifications.type }),
);
  }

  await notifyPlatformTeam({
    type: "activity",
    title: "تحديث حالة طلب مباشر",
    link: "/dashboard/requests#direct-leads",
  });
  revalidatePath("/dashboard/leads");
  revalidatePath("/account");
}

export async function submitQuoteAction(formData: FormData) {
  const { user } = await requirePermission("quotes.manage");
  if (!rateLimit(`quote:${user.id}`, 20, 60_000)) return;
  const [craftsman] = await db
    .select({ id: craftsmen.id, name: craftsmen.name })
    .from(craftsmen)
    .where(eq(craftsmen.userId, await workspaceUserIdFor(user.id)))
    .limit(1);
  if (!craftsman) return;

  const requestId = num(formData, "requestId");
  const price = num(formData, "price", 0);
  const duration = str(formData, "duration");
  const notes = str(formData, "notes");
  const includesMaterials = bool(formData, "includesMaterials");

  if (!requestId || price <= 0) return;

  const [req] = await db
    .select()
    .from(serviceRequests)
    .where(eq(serviceRequests.id, requestId))
    .limit(1);
  if (!req || !["open", "quoted"].includes(req.status)) return;

  await db.insert(quotes).values({
    requestId,
    craftsmanId: craftsman.id,
    price,
    duration,
    notes,
    includesMaterials,
    status: "pending",
  });

  if (req.status === "open") {
    await db
      .update(serviceRequests)
      .set({ status: "quoted" })
      .where(eq(serviceRequests.id, requestId));
  }

  if (req.customerUserId) {
    pushNotificationRows(
await db.insert(notifications).values({
      userId: req.customerUserId,
      title: `عرض سعر جديد على طلبك ${req.trackingCode}`,
      body: `قدّم ${craftsman.name} عرض سعر بقيمة ${price.toLocaleString("ar-EG-u-nu-latn")} ج.م`,
      link: "/account",
      type: "quote",
      isRead: false,
    }).returning({ userId: notifications.userId, title: notifications.title, body: notifications.body, link: notifications.link, type: notifications.type }),
);
  }

  await notifyPlatformTeam({
    permission: "requests.manage",
    type: "quote",
    title: "عرض سعر جديد",
    body: `${craftsman.name} — ${req.title}`,
    link: "/dashboard/requests",
  });
  revalidatePath("/dashboard/market");
  revalidatePath("/account");
  revalidatePath("/requests");
  revalidateTag("requests", "max");
}

/* ----------------------------- team ------------------------------- */

export type InviteState = { code?: string; error?: string };
export async function generateTeamInviteAction(
  _prev: InviteState,
  formData: FormData,
): Promise<InviteState> {
  const { user, scope } = await requireTeamManager();
  if (!rateLimit(`invite-create:${user.id}`, 20, 60_000))
    return { error: "انتظر دقيقة قبل إنشاء كود جديد." };
  const permissions = sanitizeGrantedPermissions(
    "moderator",
    formData.getAll("permissions").map(String),
  ).filter(
    (k) => scope !== "workspace" || DELEGABLE_WORKSPACE_KEYS.includes(k),
  );
  const label = sanitizeText(str(formData, "label"), 80);
  if (!label || !permissions.length)
    return { error: "اكتب وصف الدعوة واختر صلاحية واحدة على الأقل." };
  const code =
    "HRF-" +
    randomBytes(10).toString("hex").toUpperCase().match(/.{4}/g)!.join("-");
  await db.insert(teamInvites).values({
    code: createHash("sha256").update(code).digest("hex"),
    role: scope === "workspace" ? "editor" : "moderator",
    label,
    permissions,
    createdById: user.id,
    status: "active",
    expiresAt: new Date(Date.now() + 7 * 86_400_000),
  });
  await notifyPlatformTeam({
    type: "account",
    title: "تم إنشاء دعوة للفريق",
    body: label,
    link: "/dashboard/team",
  });
  revalidatePath("/dashboard/team");
  return { code };
}
export async function revokeTeamInviteAction(formData: FormData) {
  const { user, scope } = await requireTeamManager();
  await db
    .update(teamInvites)
    .set({ status: "revoked" })
    .where(
      and(
        eq(teamInvites.id, num(formData, "id")),
        eq(teamInvites.createdById, user.id),
        eq(teamInvites.status, "active"),
      ),
    );
  await notifyPlatformTeam({
    type: "activity",
    title: "إلغاء دعوة انضمام للفريق",
    link: "/dashboard/team",
  });
  revalidatePath("/dashboard/team");
}
export async function updateStaffAction(formData: FormData) {
  const { user, scope } = await requireTeamManager();
  const permissions = sanitizeGrantedPermissions(
    "moderator",
    formData.getAll("permissions").map(String),
  ).filter(
    (k) => scope !== "workspace" || DELEGABLE_WORKSPACE_KEYS.includes(k),
  );
  const status = str(formData, "status") === "active" ? "active" : "suspended";
  await db.transaction(async (tx) => {
    const [m] = await tx
      .update(staff)
      .set({ permissions, status })
      .where(and(eq(staff.id, num(formData, "id")), eq(staff.ownerId, user.id)))
      .returning({ id: staff.userId });
    if (m?.id && status === "suspended") {
      await tx.delete(sessions).where(eq(sessions.userId, m.id));
      forgetUserSessions(m.id);
    }
  });
  await notifyPlatformTeam({
    type: "activity",
    title: "تحديث صلاحيات عضو فريق",
    link: "/dashboard/team",
  });
  revalidatePath("/dashboard/team");
}
export async function removeStaffAction(formData: FormData) {
  const { user } = await requireTeamManager();
  await db.transaction(async (tx) => {
    const [m] = await tx
      .delete(staff)
      .where(and(eq(staff.id, num(formData, "id")), eq(staff.ownerId, user.id)))
      .returning({ id: staff.userId });
    if (!m?.id) return;
    await tx.delete(sessions).where(eq(sessions.userId, m.id));
    const [remaining] = await tx
      .select({ id: staff.id })
      .from(staff)
      .where(and(eq(staff.userId, m.id), eq(staff.status, "active")))
      .limit(1);
    if (!remaining)
      await tx
        .update(users)
        .set({ role: "customer" })
        .where(
          and(eq(users.id, m.id), inArray(users.role, ["staff", "moderator"])),
        );
    if (m?.id) forgetUserSessions(m.id);
  });
  revalidatePath("/dashboard/team");
}

/* ----------------------------- plans ------------------------------ */

export async function createPlanAction(formData: FormData) {
  await requirePermission("plans.manage");
  const name = str(formData, "name");
  const slug = slugify(str(formData, "slug") || name);
  if (!name) return;

  await db.insert(plans).values({
    name,
    slug,
    category: str(formData, "category") || "craftsman",
    tagline: str(formData, "tagline"),
    description: str(formData, "description"),
    price: num(formData, "price", 0),
    period: str(formData, "period") || "month",
    features: str(formData, "features")
      .split("\n")
      .map((f) => f.trim())
      .filter(Boolean),
    badge: str(formData, "badge"),
    accent: str(formData, "accent") || "#c8553d",
    maxPhotos: num(formData, "maxPhotos", 3),
    maxServices: num(formData, "maxServices", 3),
    teamSeats: num(formData, "teamSeats", 0),
    maxJobPosts: Math.min(100, Math.max(0, num(formData, "maxJobPosts", 1))),
    searchBoost: num(formData, "searchBoost", 0),
    analytics: bool(formData, "analytics"),
    customCard: bool(formData, "customCard"),
    coverVideo: bool(formData, "coverVideo"),
    crm: bool(formData, "crm"),
    inventory: bool(formData, "inventory"),
    academy: bool(formData, "academy"),
    ambassador: bool(formData, "ambassador"),
    monthlyUploads: Math.min(1000, Math.max(5, num(formData, "monthlyUploads", 40))),
    prioritySupport: bool(formData, "prioritySupport"),
    featured: bool(formData, "featured"),
    active: bool(formData, "active"),
    sortOrder: num(formData, "sortOrder", 99),
  });

  await notifyPlatformTeam({
    type: "activity",
    title: "إضافة باقة",
    link: "/dashboard/plans",
  });
  revalidatePath("/dashboard/plans");
  revalidatePath("/pricing");
  revalidateTag("plans", "max");
  revalidateTag("directory", { expire: 0 });
}

export async function updatePlanAction(formData: FormData) {
  await requirePermission("plans.manage");
  await db
    .update(plans)
    .set({
      name: str(formData, "name"),
      category: str(formData, "category") || "craftsman",
      tagline: str(formData, "tagline"),
      description: str(formData, "description"),
      price: num(formData, "price", 0),
      period: str(formData, "period") || "month",
      features: str(formData, "features")
        .split("\n")
        .map((f) => f.trim())
        .filter(Boolean),
      badge: str(formData, "badge"),
      accent: str(formData, "accent") || "#c8553d",
      maxPhotos: num(formData, "maxPhotos", 3),
      maxServices: num(formData, "maxServices", 3),
      teamSeats: num(formData, "teamSeats", 0),
      maxJobPosts: Math.min(100, Math.max(0, num(formData, "maxJobPosts", 1))),
      searchBoost: num(formData, "searchBoost", 0),
      analytics: bool(formData, "analytics"),
      customCard: bool(formData, "customCard"),
      coverVideo: bool(formData, "coverVideo"),
    crm: bool(formData, "crm"),
    inventory: bool(formData, "inventory"),
    academy: bool(formData, "academy"),
    ambassador: bool(formData, "ambassador"),
    monthlyUploads: Math.min(1000, Math.max(5, num(formData, "monthlyUploads", 40))),
      prioritySupport: bool(formData, "prioritySupport"),
      featured: bool(formData, "featured"),
      active: bool(formData, "active"),
      sortOrder: num(formData, "sortOrder", 99),
    })
    .where(eq(plans.id, num(formData, "id")));

  await notifyPlatformTeam({
    type: "activity",
    title: "تعديل باقة",
    link: "/dashboard/plans",
  });
  revalidatePath("/dashboard/plans");
  revalidatePath("/pricing");
  revalidateTag("plans", "max");
  revalidateTag("directory", { expire: 0 });
}

export async function togglePlanAction(formData: FormData) {
  await requirePermission("plans.manage");
  const id = num(formData, "id");
  const active = formData.get("active") === "true";
  await db.update(plans).set({ active }).where(eq(plans.id, id));
  await notifyPlatformTeam({
    type: "activity",
    title: "تحديث حالة باقة",
    link: "/dashboard/plans",
  });
  revalidatePath("/dashboard/plans");
  revalidatePath("/pricing");
  revalidateTag("plans", "max");
  revalidateTag("directory", { expire: 0 });
}

export async function deletePlanAction(formData: FormData) {
  await requirePermission("plans.manage");
  await db.delete(plans).where(eq(plans.id, num(formData, "id")));
  await notifyPlatformTeam({
    type: "activity",
    title: "حذف باقة",
    link: "/dashboard/plans",
  });
  revalidatePath("/dashboard/plans");
  revalidatePath("/pricing");
  revalidateTag("plans", "max");
}

/* ----------------------------- settings --------------------------- */

export async function updateSettingsAction(formData: FormData) {
  await requirePermission("settings.manage");
  const current = await db.select().from(siteSettings);
  const existing = current.find((row) => row.key === "site");
  const merged: SiteSettings = {
    ...DEFAULT_SETTINGS,
    ...((existing?.value ?? {}) as Partial<SiteSettings>),
    siteName: str(formData, "siteName") || DEFAULT_SETTINGS.siteName,
    tagline: str(formData, "tagline"),
    announcement: str(formData, "announcement"),
    announcementOn: bool(formData, "announcementOn"),
    primary: str(formData, "primary") || DEFAULT_SETTINGS.primary,
    secondary: str(formData, "secondary") || DEFAULT_SETTINGS.secondary,
    heroTitle: str(formData, "heroTitle"),
    heroSubtitle: str(formData, "heroSubtitle"),
    fontDisplay: str(formData, "fontDisplay") || DEFAULT_SETTINGS.fontDisplay,
    fontBody: str(formData, "fontBody") || DEFAULT_SETTINGS.fontBody,
    motion: bool(formData, "motion"),
    // contact & social links are owner-only (see actions/footer.ts) — kept as stored
    termsUpdatedAt:
      str(formData, "termsUpdatedAt") || DEFAULT_SETTINGS.termsUpdatedAt,
    privacyUpdatedAt:
      str(formData, "privacyUpdatedAt") || DEFAULT_SETTINGS.privacyUpdatedAt,
    googleVerification: str(formData, "googleVerification"),
    attachmentTtlDays: Math.min(
      365,
      Math.max(1, num(formData, "attachmentTtlDays", 14)),
    ),
  };

  if (existing) {
    await db
      .update(siteSettings)
      .set({ value: merged })
      .where(eq(siteSettings.key, "site"));
  } else {
    await db.insert(siteSettings).values({ key: "site", value: merged });
  }

  await notifyPlatformTeam({
    type: "activity",
    title: "تحديث إعدادات الموقع",
    link: "/dashboard/settings",
  });
  revalidatePath("/", "layout");
  revalidatePath("/dashboard/settings");
  revalidateTag("settings", "max");
}

/* ----------------------------- maintenance ------------------------ */

export async function purgeAttachmentsNowAction() {
  await requirePermission("settings.manage");
  const { purgeExpiredAttachments } = await import("@/lib/maintenance");
  await purgeExpiredAttachments(true);
  revalidatePath("/dashboard/settings");
  revalidatePath("/account");
  revalidatePath("/requests");
  revalidateTag("directory", { expire: 0 });
  revalidateTag("requests", { expire: 0 });
}

/* ----------------------------- reviews ---------------------------- */

/** Recompute a craftsman's public rating after any moderation change. */
async function syncCraftsmanRating(craftsmanId: number) {
  const stats = await db
    .select({
      avg: sql<number>`coalesce(avg(${reviews.rating}), 0)`,
      total: sql<number>`count(*)`,
    })
    .from(reviews)
    .where(
      and(
        eq(reviews.craftsmanId, craftsmanId),
        eq(reviews.status, "published"),
      ),
    );
  await db
    .update(craftsmen)
    .set({
      ratingTenths: Math.round(Number(stats[0]?.avg ?? 0) * 10),
      reviewsCount: Number(stats[0]?.total ?? 0),
    })
    .where(eq(craftsmen.id, craftsmanId));
  revalidateTag("directory", { expire: 0 });
}

export async function moderateReviewAction(formData: FormData) {
  const { role } = await requirePermission("reviews.moderate");
  const status = str(formData, "status") || "published";
  const id = num(formData, "id");

  const [review] = await db
    .select()
    .from(reviews)
    .where(eq(reviews.id, id))
    .limit(1);
  if (
    !review ||
    !["published", "hidden", "delete"].includes(status) ||
    (status === "delete" && role !== "owner")
  )
    return;

  if (status === "delete") {
    // Permanent removal of abusive reviews (owner / moderators only).
    await db.delete(reviews).where(eq(reviews.id, id));
    await syncCraftsmanRating(review.craftsmanId);
    const [target] = await db
      .select({ userId: craftsmen.userId })
      .from(craftsmen)
      .where(eq(craftsmen.id, review.craftsmanId))
      .limit(1);
    await notifyUser(target?.userId, {
      type: "review",
      title: "تم حذف تقييم مخالف من ملفك",
      body: "فريق حِرفتي حذف تقييماً مسيئاً أو مخالفاً لسياسة المنصة.",
      link: "/dashboard/reviews",
    });
  } else {
    await db
      .update(reviews)
      .set({ status, reply: str(formData, "reply") })
      .where(eq(reviews.id, id));
    await syncCraftsmanRating(review.craftsmanId);
  }

  await notifyPlatformTeam({
    type: "activity",
    title: "إجراء مراجعة على تقييم",
    link: "/dashboard/reviews",
  });
  revalidatePath("/dashboard/reviews");
  revalidateTag("reviews", { expire: 0 });
  revalidateTag("directory", { expire: 0 });
}

export async function replyReviewAction(formData: FormData) {
  const { user } = await requirePermission("reviews.reply");
  await db
    .update(reviews)
    .set({ reply: str(formData, "reply") })
    .where(
      and(
        eq(reviews.id, num(formData, "id")),
        inArray(
          reviews.craftsmanId,
          db
            .select({ id: craftsmen.id })
            .from(craftsmen)
            .where(eq(craftsmen.userId, await workspaceUserIdFor(user.id))),
        ),
      ),
    );
  revalidatePath("/dashboard/reviews");
  revalidateTag("reviews", { expire: 0 });
}

/* --------------------------- admin: craftsmen & users ------------- */

export async function adminCraftsmanAction(formData: FormData) {
  const id = num(formData, "id");
  const action = str(formData, "action");
  const { user: actor } = await requirePermission(
    ["approve", "reject"].includes(action)
      ? "accounts.activate"
      : action === "verify"
        ? "verifications.manage"
        : "craftsmen.manage",
  );
  const craftsman = await db
    .select()
    .from(craftsmen)
    .where(eq(craftsmen.id, id))
    .limit(1);
  if (!craftsman[0]) return;

  if (action === "approve" || action === "reject") {
    if (craftsman[0].status !== "pending") return;
    // Account-activation review (separate from identity verification):
    // approving makes the profile public and unlocks the dashboard.
    const nextStatus = action === "approve" ? "active" : "rejected";
    const changed = await db
      .update(craftsmen)
      .set({ status: nextStatus })
      .where(and(eq(craftsmen.id, id), eq(craftsmen.status, "pending")))
      .returning({ id: craftsmen.id });
    if (!changed.length) return;
    await notifyPlatformTeam({
      type: "account",
      title: action === "approve" ? "تم تفعيل حساب حرفي" : "تم رفض طلب حساب",
      body: `${craftsman[0].name} — مراجعة ${actor.name}`,
      link: "/dashboard/craftsmen",
    });
    if (craftsman[0].userId) {
      await db
        .update(users)
        .set({ status: "active" })
        .where(eq(users.id, craftsman[0].userId));
      await notifyUser(craftsman[0].userId, {
        type: "account",
        title:
          action === "approve"
            ? "تم تفعيل حسابك في حِرفتي"
            : "حسابك لسه محتاج مراجعة",
        body:
          action === "approve"
            ? "حسابك بقى نشط وملفك ظاهر للعملاء دلوقتي. كمّل بياناتك واستقبل الطلبات."
            : "راجع بيانات حسابك وحدّثها، ولو شايف إن في حاجة غلط تواصل مع الدعم.",
        link: "/dashboard",
      });
    }
  } else if (action === "verify") {
    await db
      .update(craftsmen)
      .set({ verified: !craftsman[0].verified })
      .where(eq(craftsmen.id, id));
  } else if (action === "feature") {
    await db
      .update(craftsmen)
      .set({
        featured: !craftsman[0].featured,
        featuredOrder: craftsman[0].featured ? 0 : 60,
      })
      .where(eq(craftsmen.id, id));
  } else if (action === "status") {
    const status = str(formData, "status") || "active";
    if (
      !["active", "pending", "suspended", "banned", "rejected"].includes(status)
    )
      return;
    if (craftsman[0].status === "pending" && status === "active")
      await requirePermission("accounts.activate");
    const previousStatus = craftsman[0].status;
    await db.update(craftsmen).set({ status }).where(eq(craftsmen.id, id));
    if (craftsman[0].userId && (status === "banned" || status === "active")) {
      await db
        .update(users)
        .set({ status })
        .where(eq(users.id, craftsman[0].userId));
      forgetUserSessions(craftsman[0].userId);
      if (status === "banned") {
        await db
          .delete(sessions)
          .where(eq(sessions.userId, craftsman[0].userId));
      }
    }
    if (craftsman[0].userId && status !== previousStatus) {
      const statusTitles: Record<string, string> = {
        active: "تم تفعيل حسابك في حِرفتي",
        pending: "حسابك رجع لمرحلة المراجعة",
        suspended: "تم إيقاف حسابك مؤقتاً",
        banned: "تم حظر حسابك",
        rejected: "حسابك لسه محتاج مراجعة",
      };
      await notifyUser(craftsman[0].userId, {
        type: "account",
        title: statusTitles[status] ?? "اتغيّرت حالة حسابك",
        body:
          status === "active"
            ? "حسابك بقى نشط وملفك ظاهر للعملاء دلوقتي."
            : "لو شايف إن في حاجة غلط، تواصل مع دعم حِرفتي.",
        link: "/dashboard",
      });
    }
  } else if (action === "plan") {
    const planId = num(formData, "planId", 0);
    await db
      .update(craftsmen)
      .set({ planId: planId || null })
      .where(eq(craftsmen.id, id));
    if (planId) {
      await db
        .update(subscriptions)
        .set({
          planId,
          status: "active",
          endsAt: new Date(Date.now() + 30 * 86_400_000),
        })
        .where(eq(subscriptions.craftsmanId, id));
    }
  }

  revalidatePath("/dashboard/activations");
  revalidatePath("/dashboard/craftsmen");
  revalidatePath("/dashboard/users");
  revalidateTag("directory", { expire: 0 });
}

export async function adminUserAction(formData: FormData) {
  await requirePermission("users.manage");
  const userId = num(formData, "userId");
  const status = str(formData, "status") === "banned" ? "banned" : "active";

  const [target] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!target || !["customer", "craftsman"].includes(target.role)) return;

  await db.update(users).set({ status }).where(eq(users.id, userId));
  forgetUserSessions(userId);
  if (status === "banned") {
    await db.delete(sessions).where(eq(sessions.userId, userId));
  }
  await db
    .update(craftsmen)
    .set({ status: status === "active" ? "pending" : "banned" })
    .where(eq(craftsmen.userId, userId));

  await notifyPlatformTeam({
    type: "activity",
    title: "تحديث حالة حساب",
    link: "/dashboard/users",
  });
  revalidatePath("/dashboard/users");
  revalidatePath("/dashboard/craftsmen");
  revalidateTag("directory", { expire: 0 });
}

/* --------------------------- admin: verifications ----------------- */

export async function reviewVerificationAction(formData: FormData) {
  await requirePermission("verifications.manage");
  const id = num(formData, "id");
  const status =
    str(formData, "status") === "approved" ? "approved" : "rejected";
  const adminNote = str(formData, "adminNote");

  const [req] = await db
    .select()
    .from(verificationRequests)
    .where(eq(verificationRequests.id, id))
    .limit(1);
  if (!req) return;

  await db
    .update(verificationRequests)
    .set({ status, adminNote, reviewedAt: new Date() })
    .where(eq(verificationRequests.id, id));

  const [craftsman] = await db
    .select()
    .from(craftsmen)
    .where(eq(craftsmen.id, req.craftsmanId))
    .limit(1);

  if (craftsman) {
    if (status === "approved") {
      await db
        .update(craftsmen)
        .set({ verified: true })
        .where(eq(craftsmen.id, craftsman.id));
    }
    if (craftsman.userId) {
      pushNotificationRows(
await db.insert(notifications).values({
        userId: craftsman.userId,
        title:
          status === "approved"
            ? "تم توثيق حسابك بنجاح 🎉"
            : "تحديث على طلب التوثيق",
        body:
          status === "approved"
            ? "ظهرت شارة الحرفي الموثّق على ملفك الشخصي وبطاقتك."
            : adminNote || "يرجى مراجعة المستندات وإعادة الإرسال.",
        link: "/dashboard/profile",
        type: "verification",
        isRead: false,
      }).returning({ userId: notifications.userId, title: notifications.title, body: notifications.body, link: notifications.link, type: notifications.type }),
);
    }
  }

  await notifyPlatformTeam({
    type: "activity",
    title: "مراجعة طلب توثيق هوية",
    link: "/dashboard/verifications",
  });
  revalidatePath("/dashboard/verifications");
  revalidatePath("/dashboard/craftsmen");
  revalidateTag("directory", { expire: 0 });
}

/* --------------------------- admin: reports ----------------------- */

export async function adminReportAction(formData: FormData) {
  await requirePermission("reports.manage");
  const id = num(formData, "id");
  const action = str(formData, "action");
  const adminNote = str(formData, "adminNote");

  const [rep] = await db
    .select()
    .from(reports)
    .where(eq(reports.id, id))
    .limit(1);
  if (!rep) return;

  if (action === "ban_target" && rep.craftsmanId) {
    const [craftsman] = await db
      .select()
      .from(craftsmen)
      .where(eq(craftsmen.id, rep.craftsmanId))
      .limit(1);
    if (craftsman) {
      await db
        .update(craftsmen)
        .set({ status: "banned" })
        .where(eq(craftsmen.id, craftsman.id));
      if (craftsman.userId) {
        await db
          .update(users)
          .set({ status: "banned" })
          .where(eq(users.id, craftsman.userId));
        forgetUserSessions(craftsman.userId);
        await db.delete(sessions).where(eq(sessions.userId, craftsman.userId));
      }
    }
    await db
      .update(reports)
      .set({
        status: "resolved",
        adminNote: adminNote || "تم حظر الحساب المخالف.",
      })
      .where(eq(reports.id, id));
    revalidateTag("directory", { expire: 0 });
  } else {
    const status = str(formData, "status") || "resolved";
    await db
      .update(reports)
      .set({ status, adminNote })
      .where(eq(reports.id, id));
  }

  await notifyPlatformTeam({
    type: "activity",
    title: "تحديث حالة بلاغ",
    link: "/dashboard/reports",
  });
  revalidatePath("/dashboard/reports");
  revalidatePath("/dashboard/craftsmen");
  revalidatePath("/dashboard/users");
}

/* --------------------------- admin: requests ---------------------- */

export async function adminRequestAction(formData: FormData) {
  await requirePermission("requests.manage");
  const id = num(formData, "id");
  const action = str(formData, "action");
  if (action === "delete") {
    await db.delete(serviceRequests).where(eq(serviceRequests.id, id));
  } else {
    const status = str(formData, "status") || "open";
    await db
      .update(serviceRequests)
      .set({ status })
      .where(eq(serviceRequests.id, id));
  }
  await notifyPlatformTeam({
    type: "activity",
    title: "تحديث طلب خدمة",
    link: "/dashboard/requests",
  });
  revalidatePath("/dashboard/requests");
  revalidatePath("/requests");
  revalidateTag("requests", "max");
}

/* --------------------------- admin: taxonomy ---------------------- */

export async function createSpecialtyAction(formData: FormData) {
  await requirePermission("taxonomy.manage");
  const name = str(formData, "name");
  if (!name) return;
  await db
    .insert(specialties)
    .values({
      name,
      slug:
        slugify(str(formData, "slug") || name) +
        "-" +
        Math.random().toString(36).slice(2, 4),
      icon: str(formData, "icon") || "tools",
      photo: str(formData, "photo") || "/images/crafts/craft-1.jpg",
      description: str(formData, "description"),
      active: true,
      sortOrder: num(formData, "sortOrder", 10),
    })
    .onConflictDoNothing();
  revalidatePath("/dashboard/taxonomy");
  revalidateTag("taxonomy", "max");
}

export async function toggleSpecialtyAction(formData: FormData) {
  await requirePermission("taxonomy.manage");
  await db
    .update(specialties)
    .set({ active: formData.get("active") === "true" })
    .where(eq(specialties.id, num(formData, "id")));
  revalidatePath("/dashboard/taxonomy");
  revalidateTag("taxonomy", "max");
}

export async function deleteSpecialtyAction(formData: FormData) {
  await requirePermission("taxonomy.manage");
  await db.delete(specialties).where(eq(specialties.id, num(formData, "id")));
  revalidatePath("/dashboard/taxonomy");
  revalidateTag("taxonomy", "max");
}

export async function upsertLocationAction(formData: FormData) {
  await requirePermission("taxonomy.manage");
  const governorate = str(formData, "governorate");
  if (!governorate) return;
  const areas = str(formData, "areas")
    .split(/[,\n،]+/)
    .map((a) => a.trim())
    .filter(Boolean);
  const lat = Number(formData.get("lat") || 30.0444);
  const lng = Number(formData.get("lng") || 31.2357);

  await db
    .insert(locations)
    .values({ governorate, areas, lat, lng, active: true, sortOrder: 10 })
    .onConflictDoUpdate({
      target: locations.governorate,
      set: { areas, lat, lng },
    });

  await notifyPlatformTeam({
    type: "activity",
    title: "تحديث منطقة خدمة",
    link: "/dashboard/taxonomy",
  });
  revalidatePath("/dashboard/taxonomy");
  revalidateTag("taxonomy", "max");
}

export async function deleteLocationAction(formData: FormData) {
  await requirePermission("taxonomy.manage");
  await db.delete(locations).where(eq(locations.id, num(formData, "id")));
  await notifyPlatformTeam({
    type: "activity",
    title: "إزالة منطقة خدمة",
    link: "/dashboard/taxonomy",
  });
  revalidatePath("/dashboard/taxonomy");
  revalidateTag("taxonomy", "max");
}

/* --------------------------- admin: ads --------------------------- */

export async function createAdAction(formData: FormData) {
  await requirePermission("ads.manage");
  const title = str(formData, "title");
  const advertiserName = str(formData, "advertiserName");
  if (!title || !advertiserName) return;

  await db.insert(ads).values({
    title,
    advertiserName,
    description: str(formData, "description"),
    badge: str(formData, "badge") || "إعلان مموّل",
    imageUrl: str(formData, "imageUrl") || "/images/crafts/craft-1.jpg",
    linkUrl: str(formData, "linkUrl") || "/craftsmen",
    ctaLabel: str(formData, "ctaLabel") || "تصفح العرض",
    placement: str(formData, "placement") || "directory",
    craft: str(formData, "craft"),
    city: str(formData, "city"),
    active: true,
    sortOrder: num(formData, "sortOrder", 10),
  });

  await notifyPlatformTeam({
    type: "activity",
    title: "إضافة إعلان",
    link: "/dashboard/ads",
  });
  revalidatePath("/dashboard/ads");
  revalidateTag("ads", "max");
}

export async function toggleAdAction(formData: FormData) {
  await requirePermission("ads.manage");
  await db
    .update(ads)
    .set({ active: formData.get("active") === "true" })
    .where(eq(ads.id, num(formData, "id")));
  await notifyPlatformTeam({
    type: "activity",
    title: "تحديث حالة إعلان",
    link: "/dashboard/ads",
  });
  revalidatePath("/dashboard/ads");
  revalidateTag("ads", "max");
}

export async function deleteAdAction(formData: FormData) {
  await requirePermission("ads.manage");
  await db.delete(ads).where(eq(ads.id, num(formData, "id")));
  await notifyPlatformTeam({
    type: "activity",
    title: "حذف إعلان",
    link: "/dashboard/ads",
  });
  revalidatePath("/dashboard/ads");
  revalidateTag("ads", "max");
}

/* -------------------------- subscription -------------------------- */

export async function changeSubscriptionAction(formData: FormData) {
  const { user, permissions } = await requirePermission("subscription.manage");
  const planId = num(formData, "planId", 0);
  if (!planId) return;

  const [chosenPlan] = await db
    .select()
    .from(plans)
    .where(eq(plans.id, planId))
    .limit(1);
  if (!chosenPlan || !chosenPlan.active) return;

  // Paid plans can never be self-activated: they require an approved wallet
  // transfer reviewed by the owner. Only free plans switch instantly.
  if (chosenPlan.price > 0) {
    const { redirect } = await import("next/navigation");
    void user;
    void permissions;
    redirect(`/checkout?plan=${encodeURIComponent(chosenPlan.slug)}`);
  }

  const craftsman = await db
    .select({ id: craftsmen.id })
    .from(craftsmen)
    .where(eq(craftsmen.userId, await workspaceUserIdFor(user.id)))
    .limit(1);
  if (!craftsman[0]) return;

  await db
    .update(craftsmen)
    .set({
      planId,
      accountType: "individual",
      featuredOrder: 0,
      featured: false,
    })
    .where(eq(craftsmen.id, craftsman[0].id));

  const existing = await db
    .select({ id: subscriptions.id })
    .from(subscriptions)
    .where(eq(subscriptions.craftsmanId, craftsman[0].id))
    .limit(1);

  if (existing.length) {
    await db
      .update(subscriptions)
      .set({ planId, status: "active", endsAt: null })
      .where(eq(subscriptions.id, existing[0].id));
  } else {
    await db
      .insert(subscriptions)
      .values({ craftsmanId: craftsman[0].id, planId, status: "active" });
  }

  await logAdminAction({
    actorId: user.id,
    actorRole: "craftsman",
    action: "subscription.switch_free",
    targetType: "plan",
    targetId: planId,
  });

  revalidatePath("/dashboard/subscription");
  revalidatePath("/dashboard");
  revalidateTag("directory", { expire: 0 });
}
