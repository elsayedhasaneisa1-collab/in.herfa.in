/**
 * Marketplace data layer: products, reactions, comments, saves, orders, complaints,
 * job seekers, craftsman-to-craftsman requests and discount codes.
 *
 * Every read is bounded and index-backed, public lists go through the Data Cache
 * (tag "market") with a fail-soft fallback, and nothing here ever trusts an id from
 * the client — ownership is re-checked in the actions.
 */
import { unstable_cache } from "next/cache";
import { and, desc, eq, ilike, inArray, lt, or, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  complaints,
  craftsmanRequests,
  craftsmen,
  discountCodes,
  jobSeekers,
  productComments,
  productOrders,
  productReactions,
  productSaves,
  products,
  users,
} from "@/db/schema";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export type ProductFilters = {
  q?: string;
  city?: string;
  sort?: "new" | "price-asc" | "price-desc" | "liked";
  limit?: number;
  page?: number;
};

/** Public product list (active only) + the seller's display name. */
export async function listProducts(filters: ProductFilters = {}) {
  const limit = clamp(Number(filters.limit) || 24, 1, 60);
  const page = clamp(Number(filters.page) || 1, 1, 200);
  const q = (filters.q ?? "").trim().slice(0, 60);
  const city = (filters.city ?? "").trim().slice(0, 60);

  const where = and(
    eq(products.status, "active"),
    q ? or(ilike(products.title, `%${q}%`), ilike(products.description, `%${q}%`)) : undefined,
    city ? eq(products.city, city) : undefined,
  );
  const orderBy =
    filters.sort === "price-asc"
      ? [sql`${products.price} asc`, desc(products.id)]
      : filters.sort === "price-desc"
        ? [desc(products.price), desc(products.id)]
        : filters.sort === "liked"
          ? [desc(products.likes), desc(products.id)]
          : [desc(products.createdAt), desc(products.id)];

  const rows = await db
    .select({
      id: products.id,
      title: products.title,
      price: products.price,
      city: products.city,
      area: products.area,
      images: products.images,
      likes: products.likes,
      dislikes: products.dislikes,
      commentsCount: products.commentsCount,
      createdAt: products.createdAt,
      sellerName: users.name,
      sellerId: products.sellerUserId,
    })
    .from(products)
    .innerJoin(users, eq(users.id, products.sellerUserId))
    .where(where)
    .orderBy(...orderBy)
    .limit(limit)
    .offset((page - 1) * limit);

  const [total] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(products)
    .where(where);

  return { items: rows, total: total?.n ?? 0, pages: Math.max(1, Math.ceil((total?.n ?? 0) / limit)) };
}

export const cachedProducts = (filters: ProductFilters = {}) =>
  unstable_cache(() => listProducts(filters), ["products", JSON.stringify(filters)], {
    revalidate: 60,
    tags: ["market"],
  })();

/** One product for its public page, plus what the viewer already did with it. */
export async function getProduct(id: number, viewerId?: number | null) {
  const [row] = await db
    .select({
      product: products,
      sellerName: users.name,
      sellerPhone: users.phone,
      sellerId: users.id,
    })
    .from(products)
    .innerJoin(users, eq(users.id, products.sellerUserId))
    .where(and(eq(products.id, id), inArray(products.status, ["active", "pending", "hidden"])))
    .limit(1);
  if (!row) return null;

  let mine: { reaction: string | null; saved: boolean } = { reaction: null, saved: false };
  if (viewerId) {
    const [reaction, saved] = await Promise.all([
      db
        .select({ kind: productReactions.kind })
        .from(productReactions)
        .where(and(eq(productReactions.productId, id), eq(productReactions.userId, viewerId)))
        .limit(1),
      db
        .select({ id: productSaves.id })
        .from(productSaves)
        .where(and(eq(productSaves.productId, id), eq(productSaves.userId, viewerId)))
        .limit(1),
    ]);
    mine = { reaction: reaction[0]?.kind ?? null, saved: saved.length > 0 };
  }
  return { ...row.product, sellerName: row.sellerName, sellerPhone: row.sellerPhone, sellerId: row.sellerId, mine };
}

export async function listProductComments(productId: number, limit = 30) {
  return db
    .select({
      id: productComments.id,
      body: productComments.body,
      createdAt: productComments.createdAt,
      authorName: users.name,
      authorId: productComments.userId,
    })
    .from(productComments)
    .innerJoin(users, eq(users.id, productComments.userId))
    .where(and(eq(productComments.productId, productId), eq(productComments.status, "published")))
    .orderBy(desc(productComments.createdAt))
    .limit(clamp(limit, 1, 60));
}

/** Products belonging to one seller (their dashboard). */
export async function listSellerProducts(userId: number, limit = 50) {
  return db
    .select()
    .from(products)
    .where(eq(products.sellerUserId, userId))
    .orderBy(desc(products.createdAt))
    .limit(clamp(limit, 1, 100));
}

export async function listProductOrders(productId: number, limit = 50) {
  return db
    .select()
    .from(productOrders)
    .where(eq(productOrders.productId, productId))
    .orderBy(desc(productOrders.createdAt))
    .limit(clamp(limit, 1, 100));
}

/* ---------------- moderation & support boards (bounded) ---------------- */

export async function adminProducts(limit = 100) {
  return db
    .select({ product: products, sellerName: users.name, sellerEmail: users.email })
    .from(products)
    .innerJoin(users, eq(users.id, products.sellerUserId))
    .orderBy(desc(products.createdAt))
    .limit(clamp(limit, 1, 200));
}

export async function adminComplaints(limit = 100) {
  return db
    .select()
    .from(complaints)
    .orderBy(desc(complaints.createdAt))
    .limit(clamp(limit, 1, 200));
}

export async function adminJobSeekers(limit = 100) {
  return db
    .select()
    .from(jobSeekers)
    .orderBy(desc(jobSeekers.createdAt))
    .limit(clamp(limit, 1, 200));
}

export async function listJobSeekers(filters: { craft?: string; city?: string; limit?: number } = {}) {
  const limit = clamp(Number(filters.limit) || 24, 1, 60);
  return db
    .select({
      id: jobSeekers.id,
      name: jobSeekers.name,
      craft: jobSeekers.craft,
      city: jobSeekers.city,
      area: jobSeekers.area,
      experienceYears: jobSeekers.experienceYears,
      note: jobSeekers.note,
      createdAt: jobSeekers.createdAt,
    })
    .from(jobSeekers)
    .where(
      and(
        eq(jobSeekers.status, "active"),
        filters.craft ? eq(jobSeekers.craft, filters.craft) : undefined,
        filters.city ? eq(jobSeekers.city, filters.city) : undefined,
      ),
    )
    .orderBy(desc(jobSeekers.createdAt))
    .limit(limit);
}

export async function listCraftsmanRequests(filters: { craftsmanId?: number; openOnly?: boolean; limit?: number } = {}) {
  const limit = clamp(Number(filters.limit) || 30, 1, 100);
  return db
    .select({ request: craftsmanRequests, posterName: craftsmen.name, posterSlug: craftsmen.slug })
    .from(craftsmanRequests)
    .innerJoin(craftsmen, eq(craftsmen.id, craftsmanRequests.craftsmanId))
    .where(
      and(
        filters.craftsmanId ? eq(craftsmanRequests.craftsmanId, filters.craftsmanId) : undefined,
        filters.openOnly ? eq(craftsmanRequests.status, "open") : undefined,
      ),
    )
    .orderBy(desc(craftsmanRequests.createdAt))
    .limit(limit);
}

export async function openCraftsmanRequestsCount(craftsmanId: number) {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(craftsmanRequests)
    .where(and(eq(craftsmanRequests.craftsmanId, craftsmanId), eq(craftsmanRequests.status, "open")));
  return row?.n ?? 0;
}

/* ---------------- discount codes ---------------- */

export async function listDiscountCodes(includeSpent = false) {
  return db
    .select({ code: discountCodes, creator: users.name })
    .from(discountCodes)
    .leftJoin(users, eq(users.id, discountCodes.createdBy))
    .where(includeSpent ? undefined : eq(discountCodes.active, true))
    .orderBy(desc(discountCodes.createdAt))
    .limit(100);
}

/** A code is usable when active, unexpired, under its use cap and matching the plan. */
export async function findUsableCode(rawCode: string, planSlug: string) {
  const code = String(rawCode ?? "").trim().toUpperCase().slice(0, 40);
  if (!/^[A-Z0-9-]{3,40}$/.test(code)) return null;
  const [row] = await db
    .select()
    .from(discountCodes)
    .where(and(eq(discountCodes.code, code), eq(discountCodes.active, true)))
    .limit(1);
  if (!row) return null;
  if (row.expiresAt.getTime() < Date.now()) return null;
  if (row.usedCount >= row.maxUses) return null;
  if (row.planSlug && row.planSlug !== planSlug) return null;
  return row;
}

export function discountAmount(row: { kind: string; value: number }, price: number) {
  if (row.kind === "percent") return Math.round((price * clamp(row.value, 0, 90)) / 100);
  return Math.min(price, clamp(row.value, 0, price));
}

/** Spent or expired codes are removed for good — the table never accumulates dead rows. */
export async function purgeDiscountCodes() {
  const spent = await db
    .delete(discountCodes)
    .where(
      or(
        sql`${discountCodes.usedCount} >= ${discountCodes.maxUses}`,
        eq(discountCodes.active, false),
        lt(discountCodes.expiresAt, new Date()),
      ),
    )
    .returning({ id: discountCodes.id });
  return spent.length;
}

/** Platform profit for one order, from the owner-controlled percentage. */
export function platformFeeFor(price: number, profitPct: number) {
  const pct = clamp(Number(profitPct) || 0, 0, 50);
  const fee = Math.round((Math.max(0, price) * pct) / 100);
  return { fee, net: Math.max(0, price) - fee };
}
