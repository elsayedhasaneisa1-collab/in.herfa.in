"use server";

import { and, count, eq, sql } from "drizzle-orm";
import { revalidatePath, revalidateTag, updateTag } from "next/cache";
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
  users,
  verificationRequests,
} from "@/db/schema";
import { isValidEmail, normalizeEmail } from "@/lib/auth";
import { cityCoords } from "@/lib/design";
import { requirePermission, workspaceCraftsmanId, workspaceUserIdFor } from "@/lib/guard";
import { DELEGABLE_WORKSPACE_KEYS, roleDefaults, sanitizeGrantedPermissions } from "@/lib/permissions";
import { logAdminAction } from "@/lib/audit";
import { notifyPlatform, notifyUser } from "@/lib/notifications";
import { rateLimit } from "@/lib/rate-limit";
import { isSafeMediaUrl, isSafeYoutubeUrl, sanitizeText } from "@/lib/security";
import { DEFAULT_SETTINGS, type SiteSettings } from "@/lib/settings";
import { slugify } from "@/lib/utils";

const str = (formData: FormData, key: string) => String(formData.get(key) ?? "").trim();
const num = (formData: FormData, key: string, fallback = 0) => {
  const value = Number(formData.get(key));
  return Number.isFinite(value) ? value : fallback;
};
const bool = (formData: FormData, key: string) =>
  formData.get(key) === "on" || formData.get(key) === "true";

/* ----------------------------- profile & availability -------------- */

export async function resubmitCraftsmanReviewAction() {
  const { user } = await requirePermission("profile.edit");
  const [craftsman] = await db
    .select({ id: craftsmen.id, name: craftsmen.name, status: craftsmen.status, craft: craftsmen.craft, city: craftsmen.city })
    .from(craftsmen)
    .where(eq(craftsmen.userId, await workspaceUserIdFor(user.id)))
    .limit(1);
  if (!craftsman || craftsman.status !== "rejected") return;

  await db.update(craftsmen).set({ status: "pending" }).where(eq(craftsmen.id, craftsman.id));
  await notifyPlatform({
    title: "طلب تفعيل حرفي أُعيد للمراجعة",
    body: `${craftsman.name} — ${craftsman.craft}، ${craftsman.city}`,
    link: "/dashboard/craftsmen?status=pending",
    type: "registration",
  }).catch(() => undefined);
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/craftsmen");
  updateTag("directory");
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
    lat: coords.lat,
    lng: coords.lng,
    phone: str(formData, "phone"),
    whatsapp: str(formData, "whatsapp"),
    bio: str(formData, "bio"),
    description: str(formData, "description"),
    yearsExperience: num(formData, "yearsExperience", 1),
    priceFrom: num(formData, "priceFrom", 0),
    accountType: str(formData, "accountType") === "company" ? "company" : "individual",
    availability,
    avatarUrl: str(formData, "avatarUrl"),
    coverUrl: str(formData, "coverUrl"),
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
      .set({ ...values, slug: `${base}-${Math.random().toString(36).slice(2, 5)}` })
      .where(eq(craftsmen.userId, await workspaceUserIdFor(user.id)));
  }

  // Only the account owner's own login record mirrors the profile (not a team member's).
  if ((await workspaceUserIdFor(user.id)) === user.id) {
    await db
      .update(users)
      .set({ name: values.name, phone: values.phone, city, area: values.area })
      .where(eq(users.id, user.id));
  }

  revalidatePath("/dashboard/profile");
  revalidatePath("/dashboard");
  revalidatePath("/craftsmen");
  updateTag("directory");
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

  revalidatePath("/dashboard/profile");
  revalidatePath("/craftsmen");
  updateTag("directory");
}

export async function deleteGalleryItemAction(formData: FormData) {
  const { user } = await requirePermission("profile.edit");
  const craftsmanId = await workspaceCraftsmanId(user.id);
  if (!craftsmanId) return;
  await db
    .delete(gallery)
    .where(and(eq(gallery.id, num(formData, "id")), eq(gallery.craftsmanId, craftsmanId)));
  revalidatePath("/dashboard/profile");
  revalidatePath("/craftsmen");
  updateTag("directory");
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

  await notifyPlatform({
    title: "طلب توثيق هوية جديد",
    body: `${craftsman.name} أرسل مستندات التوثيق للمراجعة.`,
    link: "/dashboard/verifications",
    type: "verification",
  }).catch(() => undefined);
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
    await db.update(cardDesigns).set(values).where(eq(cardDesigns.id, existing[0].id));
  } else {
    await db.insert(cardDesigns).values({ ...values, craftsmanId: craftsman[0].id });
  }

  revalidatePath("/dashboard/card");
  updateTag("directory");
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
    ? await db.select({ maxServices: plans.maxServices }).from(plans).where(eq(plans.id, craftsman[0].planId)).limit(1)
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
    discountPercent: Math.min(90, Math.max(0, num(formData, "discountPercent", 0))),
    warrantyMonths: Math.min(60, Math.max(0, num(formData, "warrantyMonths", 0))),
    imageUrl: str(formData, "imageUrl"),
    sortOrder: num(formData, "sortOrder", 0),
  });

  revalidatePath("/dashboard/profile");
  updateTag("directory");
}

export async function deleteServiceAction(formData: FormData) {
  const { user } = await requirePermission("services.edit");
  const craftsmanId = await workspaceCraftsmanId(user.id);
  if (!craftsmanId) return;
  await db
    .delete(services)
    .where(and(eq(services.id, num(formData, "id")), eq(services.craftsmanId, craftsmanId)));
  revalidatePath("/dashboard/profile");
  updateTag("directory");
}

/* ----------------------------- leads & marketplace quotes --------- */

export async function updateLeadAction(formData: FormData) {
  const { user } = await requirePermission("leads.manage");
  const craftsmanId = await workspaceCraftsmanId(user.id);
  if (!craftsmanId) return;
  const id = num(formData, "id");
  const status = (str(formData, "status") || "new").slice(0, 20);
  const ownLead = and(eq(leads.id, id), eq(leads.craftsmanId, craftsmanId));
  await db.update(leads).set({ status, handledBy: user.id }).where(ownLead);

  const [lead] = await db.select().from(leads).where(ownLead).limit(1);
  if (lead?.customerUserId) {
    const label = status === "contacted" ? "تم التواصل" : status === "done" ? "مكتمل" : "جديد";
    await db.insert(notifications).values({
      userId: lead.customerUserId,
      title: `تحديث حالة طلبك ${lead.trackingCode || ""}`,
      body: `أصبحت حالة طلبك الآن: ${label}`,
      link: "/account",
      type: "status",
      isRead: false,
    });
  }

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

  const [activeProfile] = await db
    .select({ id: craftsmen.id })
    .from(craftsmen)
    .where(and(eq(craftsmen.id, craftsman.id), eq(craftsmen.status, "active")))
    .limit(1);
  if (!activeProfile) return;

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
    await db.insert(notifications).values({
      userId: req.customerUserId,
      title: `عرض سعر جديد على طلبك ${req.trackingCode}`,
      body: `قدّم ${craftsman.name} عرض سعر بقيمة ${price.toLocaleString("ar-EG")} ج.م`,
      link: "/account",
      type: "quote",
      isRead: false,
    });
  }

  revalidatePath("/dashboard/market");
  revalidatePath("/account");
  revalidatePath("/requests");
  revalidateTag("requests", "max");
}

/* ----------------------------- team ------------------------------- */

export async function addStaffAction(formData: FormData) {
  const { user } = await requirePermission("team.manage");
  const name = str(formData, "name");
  const email = normalizeEmail(str(formData, "email"));
  const phone = str(formData, "phone");
  const role = str(formData, "role") || "viewer";
  const submittedPermissions = formData.getAll("permissions").map(String);
  const allowedRoles = ["editor", "sales", "viewer"];
  if (!name || name.length > 80 || !isValidEmail(email) || !allowedRoles.includes(role)) return;

  const actor = await requirePermission("team.manage");
  const actorRole = actor.role;
  const actorPermissions = actor.permissions;
  const granted = sanitizeGrantedPermissions(
    role,
    submittedPermissions.length ? submittedPermissions : roleDefaults(role),
  ).filter(
    (key) =>
      actorRole === "owner" ||
      (actorPermissions.includes(key) &&
        (actor.scope !== "workspace" || DELEGABLE_WORKSPACE_KEYS.includes(key))),
  );

  const [existingMember] = await db
    .select()
    .from(staff)
    .where(and(eq(staff.ownerId, user.id), eq(staff.email, email)))
    .limit(1);
  const [existingUser] = await db.select().from(users).where(eq(users.email, email)).limit(1);

  if (existingUser && !["customer", "staff"].includes(existingUser.role)) return;
  if (existingUser?.role === "staff") {
    const [otherMembership] = await db
      .select({ ownerId: staff.ownerId })
      .from(staff)
      .where(and(eq(staff.userId, existingUser.id), eq(staff.status, "active")))
      .limit(1);
    if (otherMembership && otherMembership.ownerId !== user.id) return;
  }

  const userId = existingUser?.id ?? null;
  if (existingUser?.role === "customer") {
    await db.update(users).set({ role: "staff", name, phone }).where(eq(users.id, existingUser.id));
  }

  const values = {
    userId,
    name,
    email,
    phone,
    role,
    permissions: granted,
    status: userId ? "active" : "invited",
  };
  if (existingMember) {
    await db.update(staff).set(values).where(and(eq(staff.id, existingMember.id), eq(staff.ownerId, user.id)));
  } else {
    await db.insert(staff).values({ ownerId: user.id, ...values });
  }

  if (userId) {
    await notifyUser(userId, {
      title: "تمت إضافتك إلى طاقم العمل",
      body: "يمكنك تسجيل الدخول ببريدك وكلمة المرور الخاصة بك. صلاحياتك يحددها مالك الفريق.",
      link: "/dashboard",
      type: "team",
    }).catch(() => undefined);
  }
  await logAdminAction({
    actorId: user.id,
    actorRole: user.role,
    action: existingMember ? "team.invitation.update" : "team.invitation.create",
    targetType: "staff",
    targetId: existingMember?.id ?? email,
    meta: { role, permissionCount: granted.length, linkedAccount: Boolean(userId) },
  });
  revalidatePath("/dashboard/team");
}

export async function updateStaffAction(formData: FormData) {
  const { user } = await requirePermission("team.manage");
  const id = num(formData, "id");
  const [member] = await db
    .select()
    .from(staff)
    .where(and(eq(staff.id, id), eq(staff.ownerId, user.id)))
    .limit(1);
  if (!member) return;

  const role = str(formData, "role") || "viewer";
  if (!["editor", "sales", "viewer"].includes(role)) return;
  const submittedPermissions = formData.getAll("permissions").map(String);
  const actor = await requirePermission("team.manage");
  const actorRole = actor.role;
  const actorPermissions = actor.permissions;
  const permissions = sanitizeGrantedPermissions(
    role,
    submittedPermissions.length ? submittedPermissions : roleDefaults(role),
  ).filter(
    (key) =>
      actorRole === "owner" ||
      (actorPermissions.includes(key) &&
        (actor.scope !== "workspace" || DELEGABLE_WORKSPACE_KEYS.includes(key))),
  );
  const status = str(formData, "status") === "suspended" ? "suspended" : member.userId ? "active" : "invited";

  await db
    .update(staff)
    .set({ role, permissions, status })
    .where(and(eq(staff.id, id), eq(staff.ownerId, user.id)));
  if (status === "suspended" && member.userId) {
    await db.delete(sessions).where(eq(sessions.userId, member.userId));
  }
  await logAdminAction({
    actorId: user.id,
    actorRole: user.role,
    action: "team.permissions.update",
    targetType: "staff",
    targetId: id,
    meta: { role, status, permissionCount: permissions.length },
  });
  revalidatePath("/dashboard/team");
}

export async function removeStaffAction(formData: FormData) {
  const { user } = await requirePermission("team.manage");
  const id = num(formData, "id");
  const [member] = await db
    .select()
    .from(staff)
    .where(and(eq(staff.id, id), eq(staff.ownerId, user.id)))
    .limit(1);
  if (!member) return;

  await db.delete(staff).where(and(eq(staff.id, id), eq(staff.ownerId, user.id)));
  if (member.userId) {
    const [otherMembership] = await db
      .select({ id: staff.id })
      .from(staff)
      .where(and(eq(staff.userId, member.userId), eq(staff.status, "active")))
      .limit(1);
    if (!otherMembership) {
      await db
        .update(users)
        .set({ role: "customer" })
        .where(and(eq(users.id, member.userId), eq(users.role, "staff")));
      await db.delete(sessions).where(eq(sessions.userId, member.userId));
    }
  }
  await logAdminAction({
    actorId: user.id,
    actorRole: user.role,
    action: "team.member.remove",
    targetType: "staff",
    targetId: id,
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
    searchBoost: num(formData, "searchBoost", 0),
    analytics: bool(formData, "analytics"),
    customCard: bool(formData, "customCard"),
    prioritySupport: bool(formData, "prioritySupport"),
    featured: bool(formData, "featured"),
    active: bool(formData, "active"),
    sortOrder: num(formData, "sortOrder", 99),
  });

  revalidatePath("/dashboard/plans");
  revalidatePath("/pricing");
  revalidateTag("plans", "max");
  updateTag("directory");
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
      searchBoost: num(formData, "searchBoost", 0),
      analytics: bool(formData, "analytics"),
      customCard: bool(formData, "customCard"),
      prioritySupport: bool(formData, "prioritySupport"),
      featured: bool(formData, "featured"),
      active: bool(formData, "active"),
      sortOrder: num(formData, "sortOrder", 99),
    })
    .where(eq(plans.id, num(formData, "id")));

  revalidatePath("/dashboard/plans");
  revalidatePath("/pricing");
  revalidateTag("plans", "max");
  updateTag("directory");
}

export async function togglePlanAction(formData: FormData) {
  await requirePermission("plans.manage");
  const id = num(formData, "id");
  const active = formData.get("active") === "true";
  await db.update(plans).set({ active }).where(eq(plans.id, id));
  revalidatePath("/dashboard/plans");
  revalidatePath("/pricing");
  revalidateTag("plans", "max");
  updateTag("directory");
}

export async function deletePlanAction(formData: FormData) {
  await requirePermission("plans.manage");
  await db.delete(plans).where(eq(plans.id, num(formData, "id")));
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
    whatsapp: str(formData, "whatsapp"),
    email: str(formData, "email"),
    phone: str(formData, "phone"),
    address: str(formData, "address"),
    facebook: str(formData, "facebook"),
    tiktok: str(formData, "tiktok"),
    instagram: str(formData, "instagram"),
    termsUpdatedAt: str(formData, "termsUpdatedAt") || DEFAULT_SETTINGS.termsUpdatedAt,
    privacyUpdatedAt: str(formData, "privacyUpdatedAt") || DEFAULT_SETTINGS.privacyUpdatedAt,
    googleVerification: str(formData, "googleVerification"),
    attachmentTtlDays: Math.min(365, Math.max(1, num(formData, "attachmentTtlDays", 14))),
    developerUrl: str(formData, "developerUrl"),
  };

  if (existing) {
    await db.update(siteSettings).set({ value: merged }).where(eq(siteSettings.key, "site"));
  } else {
    await db.insert(siteSettings).values({ key: "site", value: merged });
  }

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
}

/* ----------------------------- reviews ---------------------------- */

async function refreshCraftsmanRating(craftsmanId: number) {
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
}

export async function moderateReviewAction(formData: FormData) {
  const { user, role } = await requirePermission("reviews.moderate");
  const id = num(formData, "id");
  const status = str(formData, "status");
  if (!id || !["published", "hidden"].includes(status)) return;
  const [review] = await db.select().from(reviews).where(eq(reviews.id, id)).limit(1);
  if (!review) return;

  await db
    .update(reviews)
    .set({ status, reply: str(formData, "reply") })
    .where(eq(reviews.id, id));
  await refreshCraftsmanRating(review.craftsmanId);
  await logAdminAction({ actorId: user.id, actorRole: role, action: `review.${status}`, targetType: "review", targetId: id });
  revalidatePath("/dashboard/reviews");
  revalidatePath("/craftsmen");
  updateTag("reviews");
  updateTag("directory");
}

export async function deleteReviewAction(formData: FormData) {
  const { user, role } = await requirePermission("reviews.moderate");
  const id = num(formData, "id");
  if (!id) return;
  const [review] = await db.select().from(reviews).where(eq(reviews.id, id)).limit(1);
  if (!review) return;

  await db.delete(reviews).where(eq(reviews.id, id));
  await refreshCraftsmanRating(review.craftsmanId);
  await logAdminAction({
    actorId: user.id,
    actorRole: role,
    action: "review.delete",
    targetType: "review",
    targetId: id,
    meta: { craftsmanId: review.craftsmanId },
  });
  revalidatePath("/dashboard/reviews");
  revalidatePath("/craftsmen");
  updateTag("reviews");
  updateTag("directory");
}

export async function replyReviewAction(formData: FormData) {
  const { user } = await requirePermission("reviews.reply");
  const craftsmanId = await workspaceCraftsmanId(user.id);
  if (!craftsmanId) return;
  await db
    .update(reviews)
    .set({ reply: sanitizeText(str(formData, "reply"), 1000) })
    .where(and(eq(reviews.id, num(formData, "id")), eq(reviews.craftsmanId, craftsmanId)));
  revalidatePath("/dashboard/reviews");
  updateTag("reviews");
}

/* --------------------------- admin: craftsmen & users ------------- */

export async function adminCraftsmanAction(formData: FormData) {
  const { user, role: actorRole } = await requirePermission("craftsmen.manage");
  const id = num(formData, "id");
  const action = str(formData, "action");
  const [craftsman] = await db.select().from(craftsmen).where(eq(craftsmen.id, id)).limit(1);
  if (!craftsman) return;

  if (action === "verify") {
    await db.update(craftsmen).set({ verified: !craftsman.verified }).where(eq(craftsmen.id, id));
    await logAdminAction({ actorId: user.id, actorRole, action: "craftsman.verification.toggle", targetType: "craftsman", targetId: id });
  } else if (action === "feature") {
    await db
      .update(craftsmen)
      .set({ featured: !craftsman.featured, featuredOrder: craftsman.featured ? 0 : 60 })
      .where(eq(craftsmen.id, id));
    await logAdminAction({ actorId: user.id, actorRole, action: "craftsman.feature.toggle", targetType: "craftsman", targetId: id });
  } else if (action === "status") {
    const status = str(formData, "status");
    if (!["active", "pending", "rejected", "suspended", "banned"].includes(status)) return;
    await db.update(craftsmen).set({ status }).where(eq(craftsmen.id, id));
    if (craftsman.userId && status === "banned") {
      await db.update(users).set({ status: "banned" }).where(eq(users.id, craftsman.userId));
      await db.delete(sessions).where(eq(sessions.userId, craftsman.userId));
    } else if (craftsman.userId && status === "active" && craftsman.status === "banned") {
      await db.update(users).set({ status: "active" }).where(eq(users.id, craftsman.userId));
    }

    if (craftsman.status !== status && craftsman.userId) {
      const messages: Record<string, { title: string; body: string }> = {
        active: {
          title: "تم تفعيل حسابك الحرفي",
          body: "راجع المالك بيانات إنشاء الحساب وأصبح ملفك ظاهرًا للعملاء. هذا التفعيل ليس توثيقًا للهوية.",
        },
        pending: {
          title: "عاد حسابك إلى قائمة المراجعة",
          body: "ملفك غير ظاهر للعملاء حتى يكتمل فحص طلب التفعيل.",
        },
        rejected: {
          title: "طلب تفعيل الحساب يحتاج إلى تعديل",
          body: "لم يُعتمد الملف بعد. راجع بياناتك وتواصل مع الدعم لإعادة إرساله للمراجعة.",
        },
        suspended: {
          title: "تم إيقاف ظهور ملفك مؤقتًا",
          body: "يمكنك تسجيل الدخول ومراجعة ملفك، لكن لن يظهر للعملاء أثناء الإيقاف.",
        },
        banned: {
          title: "تم إيقاف حسابك",
          body: "تواصل مع إدارة المنصة إذا كنت تعتقد أن هذا القرار صدر بالخطأ.",
        },
      };
      const notification = messages[status];
      if (notification) {
        await notifyUser(craftsman.userId, {
          ...notification,
          link: "/dashboard",
          type: "status",
        }).catch(() => undefined);
      }
    }
    await logAdminAction({
      actorId: user.id,
      actorRole,
      action: status === "active" && craftsman.status === "pending" ? "craftsman.account.activate" : "craftsman.status.update",
      targetType: "craftsman",
      targetId: id,
      meta: { previousStatus: craftsman.status, status },
    });
    if (actorRole !== "owner") {
      await notifyPlatform({
        title: "تم تحديث حالة حساب حرفي",
        body: `${craftsman.name}: ${craftsman.status} → ${status}`,
        link: "/dashboard/craftsmen",
        type: "registration",
      }).catch(() => undefined);
    }
  } else if (action === "plan") {
    const planId = num(formData, "planId", 0);
    await db.update(craftsmen).set({ planId: planId || null }).where(eq(craftsmen.id, id));
    if (planId) {
      await db
        .update(subscriptions)
        .set({ planId, status: "active", endsAt: new Date(Date.now() + 30 * 86_400_000) })
        .where(eq(subscriptions.craftsmanId, id));
    }
    await logAdminAction({ actorId: user.id, actorRole, action: "craftsman.plan.update", targetType: "craftsman", targetId: id, meta: { planId } });
  }

  revalidatePath("/dashboard/craftsmen");
  revalidatePath("/dashboard/users");
  revalidatePath("/dashboard");
  updateTag("directory");
}

export async function adminUserAction(formData: FormData) {
  await requirePermission("users.manage");
  const userId = num(formData, "userId");
  const status = str(formData, "status") === "banned" ? "banned" : "active";

  const [target] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!target || target.role === "admin") return;

  await db.update(users).set({ status }).where(eq(users.id, userId));
  if (status === "banned") {
    await db.delete(sessions).where(eq(sessions.userId, userId));
  }
  await db.update(craftsmen).set({ status }).where(eq(craftsmen.userId, userId));

  revalidatePath("/dashboard/users");
  revalidatePath("/dashboard/craftsmen");
  updateTag("directory");
}

/* --------------------------- admin: verifications ----------------- */

export async function reviewVerificationAction(formData: FormData) {
  await requirePermission("verifications.manage");
  const id = num(formData, "id");
  const status = str(formData, "status") === "approved" ? "approved" : "rejected";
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
      await db.update(craftsmen).set({ verified: true }).where(eq(craftsmen.id, craftsman.id));
    }
    if (craftsman.userId) {
      await db.insert(notifications).values({
        userId: craftsman.userId,
        title: status === "approved" ? "تم توثيق حسابك بنجاح 🎉" : "تحديث على طلب التوثيق",
        body:
          status === "approved"
            ? "ظهرت شارة الحرفي الموثّق على ملفك الشخصي وبطاقتك."
            : adminNote || "يرجى مراجعة المستندات وإعادة الإرسال.",
        link: "/dashboard/profile",
        type: "verification",
        isRead: false,
      });
    }
  }

  revalidatePath("/dashboard/verifications");
  revalidatePath("/dashboard/craftsmen");
  updateTag("directory");
}

/* --------------------------- admin: reports ----------------------- */

export async function adminReportAction(formData: FormData) {
  await requirePermission("reports.manage");
  const id = num(formData, "id");
  const action = str(formData, "action");
  const adminNote = str(formData, "adminNote");

  const [rep] = await db.select().from(reports).where(eq(reports.id, id)).limit(1);
  if (!rep) return;

  if (action === "ban_target" && rep.craftsmanId) {
    const [craftsman] = await db
      .select()
      .from(craftsmen)
      .where(eq(craftsmen.id, rep.craftsmanId))
      .limit(1);
    if (craftsman) {
      await db.update(craftsmen).set({ status: "banned" }).where(eq(craftsmen.id, craftsman.id));
      if (craftsman.userId) {
        await db.update(users).set({ status: "banned" }).where(eq(users.id, craftsman.userId));
        await db.delete(sessions).where(eq(sessions.userId, craftsman.userId));
      }
    }
    await db
      .update(reports)
      .set({ status: "resolved", adminNote: adminNote || "تم حظر الحساب المخالف." })
      .where(eq(reports.id, id));
    updateTag("directory");
  } else {
    const status = str(formData, "status") || "resolved";
    await db.update(reports).set({ status, adminNote }).where(eq(reports.id, id));
  }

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
    await db.update(serviceRequests).set({ status }).where(eq(serviceRequests.id, id));
  }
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
      slug: slugify(str(formData, "slug") || name) + "-" + Math.random().toString(36).slice(2, 4),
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

  revalidatePath("/dashboard/taxonomy");
  revalidateTag("taxonomy", "max");
}

export async function deleteLocationAction(formData: FormData) {
  await requirePermission("taxonomy.manage");
  await db.delete(locations).where(eq(locations.id, num(formData, "id")));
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

  revalidatePath("/dashboard/ads");
  revalidateTag("ads", "max");
}

export async function toggleAdAction(formData: FormData) {
  await requirePermission("ads.manage");
  await db
    .update(ads)
    .set({ active: formData.get("active") === "true" })
    .where(eq(ads.id, num(formData, "id")));
  revalidatePath("/dashboard/ads");
  revalidateTag("ads", "max");
}

export async function deleteAdAction(formData: FormData) {
  await requirePermission("ads.manage");
  await db.delete(ads).where(eq(ads.id, num(formData, "id")));
  revalidatePath("/dashboard/ads");
  revalidateTag("ads", "max");
}

/* -------------------------- subscription -------------------------- */

export async function changeSubscriptionAction(formData: FormData) {
  const { user, permissions } = await requirePermission("subscription.manage");
  const planId = num(formData, "planId", 0);
  if (!planId) return;

  const [chosenPlan] = await db.select().from(plans).where(eq(plans.id, planId)).limit(1);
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
    .set({ planId, accountType: "individual", featuredOrder: 0, featured: false })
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
    await db.insert(subscriptions).values({ craftsmanId: craftsman[0].id, planId, status: "active" });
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
  updateTag("directory");
}
