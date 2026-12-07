import { and, asc, count, desc, eq, gte, ilike, inArray, or, sql } from "drizzle-orm";
import { ensureSeeded } from "@/lib/seed";
import { db } from "@/db";
import {
  ads,
  cardDesigns,
  craftsmen,
  favorites,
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
  specialties,
  staff,
  subscriptions,
  teamInvites,
  users,
  verificationRequests,
} from "@/db/schema";
import { CRAFT_CATALOGUE, haversineKm } from "@/lib/design";
import { approxCoord } from "@/lib/geo";
import { notificationCutoff, purgeOldNotifications } from "@/lib/maintenance";

export type CraftsmanRow = typeof craftsmen.$inferSelect;
export type PlanRow = typeof plans.$inferSelect;

export type CraftsmanWithPlan = CraftsmanRow & {
  planName: string;
  planSlug: string;
  planCategory: string;
  planPrice: number;
  planPeriod: string;
  planAccent: string;
  planBadge: string;
  planCustomCard: boolean;
  planCoverVideo: boolean;
  planSearchBoost: number;
  distanceKm?: number;
};

/**
 * Public projection for data handed to client components: the subscription tier
 * (free / paid / plan name, price) is private to the account owner, and exact
 * coordinates never leave the server.
 */
export function publicCraftsman(c: CraftsmanWithPlan): CraftsmanWithPlan {
  return {
    ...c,
    planName: "",
    planSlug: "",
    planPrice: 0,
    planBadge: "",
    planPeriod: "",
    lat: Math.round(c.lat * 100) / 100,
    lng: Math.round(c.lng * 100) / 100,
  };
}

function withPlan(
  row: CraftsmanRow & { plan?: PlanRow | null },
  distanceKm?: number,
): CraftsmanWithPlan {
  const plan = row.plan ?? null;
  return {
    ...row,
    planName: plan?.name ?? "بدون اشتراك",
    planSlug: plan?.slug ?? "",
    planCategory: plan?.category ?? "craftsman",
    planPrice: plan?.price ?? 0,
    planPeriod: plan?.period ?? "month",
    planAccent: plan?.accent ?? "#c8553d",
    planBadge: plan?.badge ?? "",
    planCustomCard: plan?.customCard ?? true,
    planCoverVideo: plan?.coverVideo ?? false,
    planSearchBoost: plan?.searchBoost ?? 0,
    distanceKm,
  };
}

/* ------------------------------------------------------------------ */
/* Taxonomy: Specialties & Locations                                    */
/* ------------------------------------------------------------------ */

export async function getSpecialties(onlyActive = true) {
  return CRAFT_CATALOGUE.filter((c) => !onlyActive || c.active).map((c, index) => ({
    ...c, name: c.key, sortOrder: index + 1,
  }));
}

export async function getLocations(onlyActive = true) {
  return db
    .select()
    .from(locations)
    .where(onlyActive ? eq(locations.active, true) : undefined)
    .orderBy(asc(locations.sortOrder), asc(locations.id));
}

/* ------------------------------------------------------------------ */
/* Plans                                                                */
/* ------------------------------------------------------------------ */

export async function getPlans(onlyActive = false) {
  return db
    .select()
    .from(plans)
    .where(onlyActive ? eq(plans.active, true) : undefined)
    .orderBy(asc(plans.sortOrder), asc(plans.price));
}

export async function getPlanBySlug(slug: string) {
  const rows = await db.select().from(plans).where(eq(plans.slug, slug)).limit(1);
  return rows[0] ?? null;
}

export async function getPlanById(id: number) {
  const rows = await db.select().from(plans).where(eq(plans.id, id)).limit(1);
  return rows[0] ?? null;
}

/* ------------------------------------------------------------------ */
/* Craftsmen Directory & Smart Recommendations                          */
/* ------------------------------------------------------------------ */

export type DirectoryFilters = {
  q?: string;
  craft?: string;
  city?: string;
  area?: string;
  verifiedOnly?: boolean;
  availableOnly?: boolean;
  emergencyOnly?: boolean;
  accountType?: string;
  userLat?: number;
  userLng?: number;
  radiusKm?: number;
  sort?: "top" | "nearest" | "new" | "price_asc" | "price_desc" | "experience";
  limit?: number;
  offset?: number;
};

/** Public payloads never expose exact work coordinates (~1 km grid only). */
function publicize<T extends CraftsmanWithPlan>(c: T): T {
  return { ...c, lat: approxCoord(c.lat), lng: approxCoord(c.lng) };
}

export function achievementsFor(c: CraftsmanRow) {
  const list: Array<{ icon: string; label: string; hint: string }> = [];
  if (c.jobsDone >= 100) list.push({ icon: "medal", label: "أكمل 100 طلب", hint: "سجل إنجاز موثّق" });
  if (c.reviewsCount >= 50) list.push({ icon: "star", label: "50 تقييم إيجابي", hint: "ثقة العملاء" });
  if (c.yearsExperience >= 3)
    list.push({ icon: "calendar", label: `${c.yearsExperience} سنة خبرة`, hint: "خبرة في المجال" });
  if (c.verified) list.push({ icon: "shield", label: "هوية موثّقة", hint: "راجعت الإدارة مستنداته" });
  if (c.ratingTenths >= 48) list.push({ icon: "crown", label: "الأعلى تقييماً", hint: "تقييم 4.8 فأكثر" });
  if (c.responseMinutes <= 30)
    list.push({ icon: "zap", label: "الأكثر التزاماً بالمواعيد", hint: "رد سريع والتزام بالتنفيذ" });
  return list;
}

export async function getCraftsmen(filters: DirectoryFilters = {}) {
  await ensureSeeded();
  const conditions = [eq(craftsmen.status, "active")];

  if (filters.q) {
    const q = `%${filters.q.trim()}%`;
    // Smart search: match craftsman fields OR offered services
    const matchingServiceCraftsmen = await db
      .select({ id: services.craftsmanId })
      .from(services)
      .where(or(ilike(services.title, q), ilike(services.description, q)));
    const serviceIds = matchingServiceCraftsmen.map((s) => s.id);

    const textFilter = or(
      ilike(craftsmen.name, q),
      ilike(craftsmen.craft, q),
      ilike(craftsmen.bio, q),
      ilike(craftsmen.description, q),
      ilike(craftsmen.city, q),
      ilike(craftsmen.area, q),
    )!;

    conditions.push(serviceIds.length ? or(textFilter, inArray(craftsmen.id, serviceIds))! : textFilter);
  }

  if (filters.craft && filters.craft !== "الكل") {
    conditions.push(eq(craftsmen.craft, filters.craft));
  }
  if (filters.city && filters.city !== "الكل") {
    conditions.push(eq(craftsmen.city, filters.city));
  }
  if (filters.area && filters.area !== "الكل") {
    conditions.push(ilike(craftsmen.area, `%${filters.area.trim()}%`));
  }
  if (filters.verifiedOnly) {
    conditions.push(eq(craftsmen.verified, true));
  }
  if (filters.accountType && filters.accountType !== "all") {
    conditions.push(eq(craftsmen.accountType, filters.accountType));
  }

  const rows = await db
    .select({ craftsman: craftsmen, plan: plans })
    .from(craftsmen)
    .leftJoin(plans, eq(craftsmen.planId, plans.id))
    .where(and(...conditions))
    .orderBy(desc(craftsmen.featuredOrder), desc(craftsmen.ratingTenths), desc(craftsmen.reviewsCount))
    .limit(filters.limit ?? 80)
    .offset(filters.offset ?? 0);

  let mapped = rows.map((r) => {
    const dist =
      typeof filters.userLat === "number" && typeof filters.userLng === "number"
        ? haversineKm(filters.userLat, filters.userLng, r.craftsman.lat, r.craftsman.lng)
        : undefined;
    return withPlan({ ...r.craftsman, plan: r.plan }, dist);
  });

  if (filters.availableOnly) {
    mapped = mapped.filter((c) => c.availability?.availableNow !== false);
  }
  if (filters.emergencyOnly) {
    mapped = mapped.filter((c) => c.availability?.emergency24h === true);
  }
  if (filters.radiusKm && typeof filters.userLat === "number") {
    mapped = mapped.filter((c) => (c.distanceKm ?? Number.POSITIVE_INFINITY) <= filters.radiusKm!);
  }

  switch (filters.sort) {
    case "nearest":
      mapped.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
      break;
    case "new":
      mapped.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      break;
    case "price_asc":
      mapped.sort((a, b) => a.priceFrom - b.priceFrom);
      break;
    case "price_desc":
      mapped.sort((a, b) => b.priceFrom - a.priceFrom);
      break;
    case "experience":
      mapped.sort((a, b) => b.yearsExperience - a.yearsExperience);
      break;
    default:
      mapped.sort((a, b) => {
        const scoreA =
          a.planSearchBoost + (a.featured ? 40 : 0) + (a.verified ? 15 : 0) + a.ratingTenths * 2;
        const scoreB =
          b.planSearchBoost + (b.featured ? 40 : 0) + (b.verified ? 15 : 0) + b.ratingTenths * 2;
        return scoreB - scoreA;
      });
  }

  return mapped.map(publicize);
}

export async function getCraftsmenBySlugs(slugs: string[]) {
  if (!slugs.length) return [];
  const rows = await db
    .select({ craftsman: craftsmen, plan: plans })
    .from(craftsmen)
    .leftJoin(plans, eq(craftsmen.planId, plans.id))
    .where(and(eq(craftsmen.status, "active"), inArray(craftsmen.slug, slugs.slice(0, 4))));

  const ids = rows.map((r) => r.craftsman.id);
  const serviceRows = ids.length
    ? await db.select().from(services).where(inArray(services.craftsmanId, ids))
    : [];

  return rows.map((r) => ({
    ...publicize(withPlan({ ...r.craftsman, plan: r.plan })),
    services: serviceRows.filter((s) => s.craftsmanId === r.craftsman.id),
  }));
}

export async function getCraftsmanBySlug(slug: string) {
  await ensureSeeded();
  // Metadata and the RSC renderer may receive decoded vs percent-encoded route segments.
  try { slug = decodeURIComponent(slug).normalize("NFC"); } catch { return null; }
  if(!slug || slug.length > 200 || /[\/\\]/.test(slug)) return null;
  const rows = await db
    .select({ craftsman: craftsmen, plan: plans })
    .from(craftsmen)
    .leftJoin(plans, eq(craftsmen.planId, plans.id))
    .where(eq(craftsmen.slug, slug))
    .limit(1);
  const row = rows[0];
  if (!row || row.craftsman.status !== "active") return null;
  return publicize(withPlan({ ...row.craftsman, plan: row.plan }));
}

export async function getCraftsmanByUserId(userId: number) {
  const rows = await db
    .select({ craftsman: craftsmen, plan: plans })
    .from(craftsmen)
    .leftJoin(plans, eq(craftsmen.planId, plans.id))
    .where(eq(craftsmen.userId, userId))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  return withPlan({ ...row.craftsman, plan: row.plan });
}

export async function getCraftsmanServices(craftsmanId: number) {
  return db
    .select()
    .from(services)
    .where(eq(services.craftsmanId, craftsmanId))
    .orderBy(asc(services.sortOrder), asc(services.id));
}

export async function getMarketplaceServices(filters: {
  q?: string;
  craft?: string;
  city?: string;
  limit?: number;
}) {
  const conditions = [eq(craftsmen.status, "active")];
  if (filters.craft && filters.craft !== "الكل") conditions.push(eq(craftsmen.craft, filters.craft));
  if (filters.city && filters.city !== "الكل") conditions.push(eq(craftsmen.city, filters.city));
  if (filters.q) {
    const q = `%${filters.q.trim()}%`;
    conditions.push(or(ilike(services.title, q), ilike(services.description, q), ilike(craftsmen.name, q))!);
  }

  return db
    .select({
      service: services,
      craftsmanName: craftsmen.name,
      craftsmanSlug: craftsmen.slug,
      craft: craftsmen.craft,
      city: craftsmen.city,
      area: craftsmen.area,
      verified: craftsmen.verified,
      ratingTenths: craftsmen.ratingTenths,
      avatarUrl: craftsmen.avatarUrl,
    })
    .from(services)
    .innerJoin(craftsmen, eq(craftsmen.id, services.craftsmanId))
    .where(and(...conditions))
    .orderBy(desc(craftsmen.featuredOrder), asc(services.price))
    .limit(filters.limit ?? 48);
}

export async function getCraftsmanGallery(craftsmanId: number) {
  return db
    .select()
    .from(gallery)
    .where(eq(gallery.craftsmanId, craftsmanId))
    .orderBy(asc(gallery.sortOrder), asc(gallery.id));
}

export async function getCraftsmanReviews(craftsmanId: number, onlyPublished = true) {
  return db
    .select()
    .from(reviews)
    .where(
      onlyPublished
        ? and(eq(reviews.craftsmanId, craftsmanId), eq(reviews.status, "published"))
        : eq(reviews.craftsmanId, craftsmanId),
    )
    .orderBy(desc(reviews.createdAt));
}

export async function getCardDesign(craftsmanId: number) {
  const rows = await db
    .select()
    .from(cardDesigns)
    .where(eq(cardDesigns.craftsmanId, craftsmanId))
    .limit(1);
  return rows[0] ?? null;
}

export async function getLeads(craftsmanId: number) {
  return db
    .select()
    .from(leads)
    .where(eq(leads.craftsmanId, craftsmanId))
    .orderBy(desc(leads.createdAt));
}

export async function getStaff(ownerId: number) {
  return db.select().from(staff).where(eq(staff.ownerId, ownerId)).orderBy(asc(staff.id));
}

/** Invite codes generated by a workspace/platform owner, newest first. */
export async function getTeamInvites(ownerId: number) {
  return db
    .select({id:teamInvites.id,label:teamInvites.label,status:teamInvites.status,permissions:teamInvites.permissions,expired:sql<boolean>`coalesce(${teamInvites.expiresAt} <= now(), false)`})
    .from(teamInvites)
    .where(eq(teamInvites.createdById, ownerId))
    .orderBy(desc(teamInvites.createdAt))
    .limit(20);
}

export async function getTopRated(limit = 6) {
  await ensureSeeded();
  const rows = await db
    .select({ craftsman: craftsmen, plan: plans })
    .from(craftsmen)
    .leftJoin(plans, eq(craftsmen.planId, plans.id))
    .where(eq(craftsmen.status, "active"))
    .orderBy(desc(craftsmen.featuredOrder), desc(craftsmen.ratingTenths), desc(craftsmen.reviewsCount))
    .limit(limit);
  return rows.map((r) => publicize(withPlan({ ...r.craftsman, plan: r.plan })));
}

export async function getRecentCraftsmen(limit = 6) {
  await ensureSeeded();
  const rows = await db
    .select({ craftsman: craftsmen, plan: plans })
    .from(craftsmen)
    .leftJoin(plans, eq(craftsmen.planId, plans.id))
    .where(eq(craftsmen.status, "active"))
    .orderBy(desc(craftsmen.createdAt))
    .limit(limit);
  return rows.map((r) => publicize(withPlan({ ...r.craftsman, plan: r.plan })));
}

/** Latest work photos from active craftsmen — the public showcase on the homepage. */
export async function getRecentWorks(limit = 8) {
  await ensureSeeded();
  return db
    .select({
      id: gallery.id,
      url: gallery.url,
      thumbnailUrl: gallery.thumbnailUrl,
      caption: gallery.caption,
      slug: craftsmen.slug,
      name: craftsmen.name,
      craft: craftsmen.craft,
      city: craftsmen.city,
    })
    .from(gallery)
    .innerJoin(craftsmen, eq(gallery.craftsmanId, craftsmen.id))
    .where(and(eq(craftsmen.status, "active"), eq(gallery.mediaType, "image")))
    .orderBy(desc(gallery.id))
    .limit(limit);
}

export async function getPlatformStats() {
  await ensureSeeded();
  const [craftsmenCount] = await db
    .select({ value: count() })
    .from(craftsmen)
    .where(eq(craftsmen.status, "active"));
  const [reviewsCount] = await db.select({ value: count() }).from(reviews);
  const [servicesCount] = await db.select({ value: count() }).from(services);
  const [requestsCount] = await db.select({ value: count() }).from(serviceRequests);
  const cities = await db
    .select({ city: craftsmen.city, value: count() })
    .from(craftsmen)
    .where(eq(craftsmen.status, "active"))
    .groupBy(craftsmen.city)
    .orderBy(desc(count()));
  const avg = await db
    .select({ value: sql<number>`coalesce(avg(${craftsmen.ratingTenths}), 0)` })
    .from(craftsmen)
    .where(eq(craftsmen.status, "active"));
  return {
    craftsmen: craftsmenCount?.value ?? 0,
    reviews: reviewsCount?.value ?? 0,
    services: servicesCount?.value ?? 0,
    requests: requestsCount?.value ?? 0,
    cities: cities.length,
    citiesList: cities.map((c) => c.city),
    rating: Math.round(((avg?.[0]?.value ?? 0) as number) / 10) / 10,
  };
}

export async function getLatestReviews(limit = 6) {
  await ensureSeeded();
  return db
    .select({
      review: reviews,
      craftsmanName: craftsmen.name,
      craftsmanSlug: craftsmen.slug,
      craft: craftsmen.craft,
    })
    .from(reviews)
    .innerJoin(craftsmen, eq(craftsmen.id, reviews.craftsmanId))
    .where(and(eq(reviews.status,"published"),eq(craftsmen.status,"active")))
    .orderBy(desc(reviews.createdAt))
    .limit(limit);
}

/* ------------------------------------------------------------------ */
/* Service Requests & Quotes (Marketplace)                              */
/* ------------------------------------------------------------------ */

export async function getOpenMarketplaceRequests(filters: {
  craft?: string;
  city?: string;
  limit?: number;
} = {}) {
  const conditions = [inArray(serviceRequests.status, ["open", "quoted"])];
  if (filters.craft && filters.craft !== "الكل") conditions.push(eq(serviceRequests.craft, filters.craft));
  if (filters.city && filters.city !== "الكل") conditions.push(eq(serviceRequests.city, filters.city));

  const reqs = await db
    .select()
    .from(serviceRequests)
    .where(and(...conditions))
    .orderBy(desc(serviceRequests.createdAt))
    .limit(filters.limit ?? 30);

  const reqIds = reqs.map((r) => r.id);
  const quoteRows = reqIds.length
    ? await db
        .select({ requestId: quotes.requestId, value: count() })
        .from(quotes)
        .where(inArray(quotes.requestId, reqIds))
        .groupBy(quotes.requestId)
    : [];

  return reqs.map((req) => ({
    ...req,
    // Hide phone on public list
    customerPhone: "",
    quotesCount: Number(quoteRows.find((q) => q.requestId === req.id)?.value ?? 0),
  }));
}

export async function getCustomerRequests(userId: number, phone?: string) {
  const cond = eq(serviceRequests.customerUserId,userId);

  const reqs = await db
    .select()
    .from(serviceRequests)
    .where(cond)
    .orderBy(desc(serviceRequests.createdAt));

  return attachQuotesToRequests(reqs);
}

export async function getRequestByTracking(trackingCode: string, phone: string) {
  const reqs = await db
    .select()
    .from(serviceRequests)
    .where(
      and(
        eq(serviceRequests.trackingCode, trackingCode.trim().toUpperCase()),
        eq(serviceRequests.customerPhone, phone.trim()),
      ),
    )
    .limit(1);
  if (!reqs.length) return null;
  const enriched = await attachQuotesToRequests(reqs);
  return enriched[0] ?? null;
}

async function attachQuotesToRequests(reqs: (typeof serviceRequests.$inferSelect)[]) {
  if (!reqs.length) return [];
  const reqIds = reqs.map((r) => r.id);
  const quoteRows = await db
    .select({
      quote: quotes,
      craftsmanName: craftsmen.name,
      craftsmanSlug: craftsmen.slug,
      craftsmanPhone: craftsmen.phone,
      craftsmanAvatar: craftsmen.avatarUrl,
      craftsmanRating: craftsmen.ratingTenths,
      craftsmanVerified: craftsmen.verified,
      craftsmanYears: craftsmen.yearsExperience,
    })
    .from(quotes)
    .innerJoin(craftsmen, eq(craftsmen.id, quotes.craftsmanId))
    .where(inArray(quotes.requestId, reqIds))
    .orderBy(asc(quotes.price));

  return reqs.map((req) => ({
    ...req,
    quotes: quoteRows.filter((q) => q.quote.requestId === req.id),
  }));
}

export async function getCraftsmanQuotes(craftsmanId: number) {
  return db
    .select({
      quote: quotes,
      request: serviceRequests,
    })
    .from(quotes)
    .innerJoin(serviceRequests, eq(serviceRequests.id, quotes.requestId))
    .where(eq(quotes.craftsmanId, craftsmanId))
    .orderBy(desc(quotes.createdAt));
}

export async function getCraftsmanVerification(craftsmanId: number) {
  return db
    .select()
    .from(verificationRequests)
    .where(eq(verificationRequests.craftsmanId, craftsmanId))
    .orderBy(desc(verificationRequests.createdAt));
}

/* ------------------------------------------------------------------ */
/* Notifications & Favorites                                            */
/* ------------------------------------------------------------------ */

export async function getUserNotifications(userId: number, limit = 25) {
  void purgeOldNotifications(); // 48h lifespan, silent — throttled to one sweep/hour/instance
  return db
    .select()
    .from(notifications)
    // hide anything past the 48h lifespan at once, even before the hourly sweep deletes it
    .where(and(eq(notifications.userId, userId), gte(notifications.createdAt, notificationCutoff())))
    .orderBy(desc(notifications.createdAt))
    .limit(limit);
}

export async function getUnreadNotificationsCount(userId: number) {
  const [row] = await db
    .select({ value: count() })
    .from(notifications)
    .where(
      and(
        eq(notifications.userId, userId),
        eq(notifications.isRead, false),
        gte(notifications.createdAt, notificationCutoff()),
      ),
    );
  return Number(row?.value ?? 0);
}

export async function getSavedCraftsmen(userId?: number | null, visitorKey?: string) {
  const cond = userId
    ? visitorKey
      ? or(eq(favorites.userId, userId), eq(favorites.visitorKey, visitorKey))!
      : eq(favorites.userId, userId)
    : visitorKey
      ? eq(favorites.visitorKey, visitorKey)
      : null;

  if (!cond) return [];

  const favRows = await db.select({ craftsmanId: favorites.craftsmanId }).from(favorites).where(cond);
  const ids = [...new Set(favRows.map((f) => f.craftsmanId))];
  if (!ids.length) return [];

  const rows = await db
    .select({ craftsman: craftsmen, plan: plans })
    .from(craftsmen)
    .leftJoin(plans, eq(craftsmen.planId, plans.id))
    .where(and(eq(craftsmen.status, "active"), inArray(craftsmen.id, ids)));
  return rows.map((r) => publicize(withPlan({ ...r.craftsman, plan: r.plan })));
}

export async function getCustomerDirectLeads(userId: number, phone?: string) {
  const cond = eq(leads.customerUserId,userId);
  return db
    .select({
      lead: leads,
      craftsmanName: craftsmen.name,
      craftsmanSlug: craftsmen.slug,
      craft: craftsmen.craft,
    })
    .from(leads)
    .innerJoin(craftsmen, eq(craftsmen.id, leads.craftsmanId))
    .where(cond)
    .orderBy(desc(leads.createdAt));
}

/* ------------------------------------------------------------------ */
/* Ads                                                                  */
/* ------------------------------------------------------------------ */

export async function getActiveAds(placement?: string, limit = 4) {
  const cond = placement
    ? and(eq(ads.active, true), eq(ads.placement, placement))
    : eq(ads.active, true);
  return db.select().from(ads).where(cond).orderBy(asc(ads.sortOrder), desc(ads.createdAt)).limit(limit);
}

export async function getAdminAds() {
  return db.select().from(ads).orderBy(asc(ads.sortOrder), desc(ads.createdAt));
}

/* ------------------------------------------------------------------ */
/* Admin Queries                                                        */
/* ------------------------------------------------------------------ */

/** Bounded like every other board: newest first, one indexed sort, no full-table pull. */
export async function getAdminCraftsmen(onlyPending = false, limit = 500) {
  const size = Math.min(1000, Math.max(20, limit));
  const rows = await db
    .select({ craftsman: craftsmen, plan: plans })
    .from(craftsmen)
    .leftJoin(plans, eq(craftsmen.planId, plans.id))
    .where(onlyPending?eq(craftsmen.status,"pending"):undefined)
    .orderBy(desc(craftsmen.createdAt), desc(craftsmen.id))
    .limit(size);
  return rows.map((r) => withPlan({ ...r.craftsman, plan: r.plan }));
}

export async function getAdminDirectLeads(){
  return db.select({id:leads.id,name:leads.name,phone:leads.phone,message:leads.message,craftsman:craftsmen.name,createdAt:leads.createdAt}).from(leads).innerJoin(craftsmen,eq(leads.craftsmanId,craftsmen.id)).orderBy(desc(leads.createdAt)).limit(100);
}

/** Bounded: the users board must not pull the whole table on every visit. */
export async function getAdminUsers(limit = 500) {
  const size = Math.min(1000, Math.max(20, limit));
  return db
    .select()
    .from(users)
    .orderBy(desc(users.createdAt), desc(users.id))
    .limit(size);
}

export async function getPendingReviews() {
  return db
    .select({
      review: reviews,
      craftsmanName: craftsmen.name,
      craftsmanSlug: craftsmen.slug,
    })
    .from(reviews)
    .innerJoin(craftsmen, eq(craftsmen.id, reviews.craftsmanId))
    .orderBy(desc(reviews.createdAt));
}

export async function getAdminVerifications() {
  return db
    .select({
      verification: verificationRequests,
      craftsmanName: craftsmen.name,
      craftsmanSlug: craftsmen.slug,
      craft: craftsmen.craft,
      city: craftsmen.city,
      verified: craftsmen.verified,
    })
    .from(verificationRequests)
    .innerJoin(craftsmen, eq(craftsmen.id, verificationRequests.craftsmanId))
    .orderBy(desc(verificationRequests.createdAt));
}

export async function getAdminReports() {
  return db
    .select({
      report: reports,
      craftsmanName: craftsmen.name,
      craftsmanSlug: craftsmen.slug,
    })
    .from(reports)
    .leftJoin(craftsmen, eq(craftsmen.id, reports.craftsmanId))
    .orderBy(desc(reports.createdAt));
}

/**
 * Requests board (لوحة الطلبات). Bounded on purpose: the table grows forever and an
 * unlimited select + in-memory join is what made the board slow/broken. Newest first,
 * index-backed, quotes attached in one batched query.
 */
export async function getAdminRequests(limit = 200) {
  const size = Math.min(500, Math.max(20, limit));
  const reqs = await db
    .select()
    .from(serviceRequests)
    .orderBy(desc(serviceRequests.createdAt), desc(serviceRequests.id))
    .limit(size);
  return attachQuotesToRequests(reqs);
}

export async function getAdminOverviewStats() {
  const [cCount] = await db.select({ value: count() }).from(craftsmen);
  const [uCount] = await db.select({ value: count() }).from(users).where(eq(users.role, "customer"));
  const [reqCount] = await db.select({ value: count() }).from(serviceRequests);
  const [leadCount] = await db.select({ value: count() }).from(leads);
  const [repOpen] = await db.select({ value: count() }).from(reports).where(eq(reports.status, "open"));
  const [verPending] = await db
    .select({ value: count() })
    .from(verificationRequests)
    .where(eq(verificationRequests.status, "pending"));
  const [adsActive] = await db.select({ value: count() }).from(ads).where(eq(ads.active, true));
  const [pendingCraftsmen] = await db
    .select({ value: count() })
    .from(craftsmen)
    .where(eq(craftsmen.status, "pending"));
  const [mrrRow] = await db
    .select({ value: sql<number>`coalesce(sum(${plans.price}), 0)` })
    .from(craftsmen)
    .innerJoin(plans, eq(plans.id, craftsmen.planId))
    .where(eq(craftsmen.status, "active"));

  return {
    craftsmen: Number(cCount?.value ?? 0),
    customers: Number(uCount?.value ?? 0),
    requests: Number(reqCount?.value ?? 0),
    leads: Number(leadCount?.value ?? 0),
    openReports: Number(repOpen?.value ?? 0),
    pendingVerifications: Number(verPending?.value ?? 0),
    pendingCraftsmen: Number(pendingCraftsmen?.value ?? 0),
    activeAds: Number(adsActive?.value ?? 0),
    monthlyRevenue: Number(mrrRow?.value ?? 0),
  };
}

export async function getCraftsmanAnalytics(craftsmanId: number) {
  const [favCount] = await db
    .select({ value: count() })
    .from(favorites)
    .where(eq(favorites.craftsmanId, craftsmanId));
  const [quotesTotal] = await db
    .select({ value: count() })
    .from(quotes)
    .where(eq(quotes.craftsmanId, craftsmanId));
  const [quotesAccepted] = await db
    .select({ value: count() })
    .from(quotes)
    .where(and(eq(quotes.craftsmanId, craftsmanId), eq(quotes.status, "accepted")));
  const [leadsTotal] = await db
    .select({ value: count() })
    .from(leads)
    .where(eq(leads.craftsmanId, craftsmanId));
  return {
    favorites: Number(favCount?.value ?? 0),
    quotesTotal: Number(quotesTotal?.value ?? 0),
    quotesAccepted: Number(quotesAccepted?.value ?? 0),
    leadsTotal: Number(leadsTotal?.value ?? 0),
  };
}

export async function getCraftsmanIdsByPlan(planId: number) {
  const rows = await db
    .select({ id: craftsmen.id })
    .from(craftsmen)
    .where(eq(craftsmen.planId, planId));
  return rows.map((r) => r.id);
}

export async function countLeadsForPlan(planId: number) {
  const ids = await getCraftsmanIdsByPlan(planId);
  if (!ids.length) return 0;
  const rows = await db.select({ value: count() }).from(leads).where(inArray(leads.craftsmanId, ids));
  return rows[0]?.value ?? 0;
}

/* ------------------------------------------------------------------ */
/* Cost estimator, challenge, bookings, history, admin analytics        */
/* ------------------------------------------------------------------ */

export async function getEstimateStats() {
  const rows = await db
    .select({
      craft: craftsmen.craft,
      min: sql<number>`coalesce(min(${services.price}), 0)`,
      avg: sql<number>`coalesce(avg(${services.price}), 0)`,
      max: sql<number>`coalesce(max(${services.price}), 0)`,
      total: count(),
    })
    .from(services)
    .innerJoin(craftsmen, eq(craftsmen.id, services.craftsmanId))
    .where(eq(craftsmen.status, "active"))
    .groupBy(craftsmen.craft);
  return rows.map((r) => ({
    craft: r.craft,
    min: Number(r.min),
    avg: Math.round(Number(r.avg)),
    max: Number(r.max),
    total: Number(r.total),
  }));
}

export async function getMonthlyChallenge(limit = 10) {
  await ensureSeeded();
  const rows = await db
    .select({ craftsman: craftsmen, plan: plans })
    .from(craftsmen)
    .leftJoin(plans, eq(craftsmen.planId, plans.id))
    .where(eq(craftsmen.status, "active"))
    .orderBy(
      desc(sql`${craftsmen.ratingTenths} * ${craftsmen.reviewsCount} + ${craftsmen.jobsDone} / 10`),
    )
    .limit(limit);
  return rows.map((r, i) => ({
    ...publicize(withPlan({ ...r.craftsman, plan: r.plan })),
    rank: i + 1,
    score: Math.round(r.craftsman.ratingTenths * r.craftsman.reviewsCount + r.craftsman.jobsDone / 10),
  }));
}

export async function getCraftsmanBookings(craftsmanId: number) {
  return db
    .select()
    .from(serviceRequests)
    .where(
      and(
        eq(serviceRequests.assignedCraftsmanId, craftsmanId),
        inArray(serviceRequests.status, ["accepted", "in_progress"]),
      ),
    )
    .orderBy(asc(serviceRequests.bookingAt));
}

export async function getServiceHistory(userId: number, phone?: string) {
  const cond = eq(serviceRequests.customerUserId,userId);
  const rows = await db
    .select()
    .from(serviceRequests)
    .where(and(cond, inArray(serviceRequests.status, ["completed", "cancelled"])))
    .orderBy(desc(serviceRequests.createdAt));
  return attachQuotesToRequests(rows);
}

export async function getAdminAnalytics() {
  const [dist, specDemand, cityDemand, citySupply, statusRows, responseRow, suspicious, revenue, adStats] =
    await Promise.all([
      db
        .select({ city: craftsmen.city, value: count() })
        .from(craftsmen)
        .where(eq(craftsmen.status, "active"))
        .groupBy(craftsmen.city),
      db
        .select({ craft: serviceRequests.craft, value: count() })
        .from(serviceRequests)
        .groupBy(serviceRequests.craft)
        .orderBy(desc(count())),
      db
        .select({ city: serviceRequests.city, value: count() })
        .from(serviceRequests)
        .groupBy(serviceRequests.city),
      db
        .select({ city: craftsmen.city, value: count() })
        .from(craftsmen)
        .where(eq(craftsmen.status, "active"))
        .groupBy(craftsmen.city),
      db.select({ status: serviceRequests.status, value: count() }).from(serviceRequests).groupBy(serviceRequests.status),
      db
        .select({ value: sql<number>`coalesce(avg(${craftsmen.responseMinutes}), 0)` })
        .from(craftsmen)
        .where(eq(craftsmen.status, "active")),
      db
        .select({ author: reviews.authorName, value: count() })
        .from(reviews)
        .groupBy(reviews.authorName)
        .having(sql`count(*) > 2`),
      db
        .select({
          category: plans.category,
          subs: count(),
          revenue: sql<number>`coalesce(sum(${plans.price}), 0)`,
        })
        .from(subscriptions)
        .innerJoin(plans, eq(plans.id, subscriptions.planId))
        .where(eq(subscriptions.status, "active"))
        .groupBy(plans.category),
      db
        .select({
          clicks: sql<number>`coalesce(sum(${ads.clicks}), 0)`,
          active: count(),
        })
        .from(ads)
        .where(eq(ads.active, true)),
    ]);

  const locs = await getLocations(true);
  const supplyMap = new Map(citySupply.map((c) => [c.city, Number(c.value)]));
  const totalReq = statusRows.reduce((a, b) => a + Number(b.value), 0);
  const completed = Number(statusRows.find((s) => s.status === "completed")?.value ?? 0);

  return {
    distribution: dist.map((d) => {
      const loc = locs.find((l) => l.governorate === d.city);
      return {
        city: d.city,
        count: Number(d.value),
        lat: loc?.lat ?? 30.0444,
        lng: loc?.lng ?? 31.2357,
      };
    }),
    topSpecialties: specDemand.map((s) => ({ craft: s.craft, requests: Number(s.value) })),
    demandGaps: cityDemand
      .map((c) => ({
        city: c.city,
        requests: Number(c.value),
        craftsmen: supplyMap.get(c.city) ?? 0,
      }))
      .sort((a, b) => b.requests - b.craftsmen - (a.requests - a.craftsmen)),
    completionRate: totalReq ? Math.round((completed / totalReq) * 100) : 0,
    avgResponseMinutes: Math.round(Number(responseRow[0]?.value ?? 0)),
    suspiciousAuthors: suspicious.map((s) => ({ author: s.author, count: Number(s.value) })),
    revenue: revenue.map((r) => ({
      category: r.category,
      subs: Number(r.subs),
      revenue: Number(r.revenue),
    })),
    adClicks: Number(adStats[0]?.clicks ?? 0),
    activeAds: Number(adStats[0]?.active ?? 0),
  };
}
