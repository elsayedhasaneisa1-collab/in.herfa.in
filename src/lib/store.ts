import { and, desc, eq, ilike, lt, or, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  craftsmen,
  discountCodes,
  jobPosts,
  plans,
  productComments,
  productFavorites,
  productOrders,
  productReactions,
  products,
  siteSettings,
  users,
} from "@/db/schema";

/* ------------------------------------------------------------------ */
/* Owner-controlled store settings (site_settings key "store")          */
/* ------------------------------------------------------------------ */

export type StoreSettings = {
  /** platform share of every sale, 0–50 %. 0 = no commission (nothing is shown to anyone) */
  commissionPercent: number;
  /** photos allowed per product, 1–10 */
  maxImages: number;
};

export const STORE_DEFAULTS: StoreSettings = { commissionPercent: 0, maxImages: 5 };

export function clampStoreSettings(v: Partial<StoreSettings>): StoreSettings {
  const c = Math.round(Number(v.commissionPercent ?? STORE_DEFAULTS.commissionPercent));
  const m = Math.round(Number(v.maxImages ?? STORE_DEFAULTS.maxImages));
  return {
    commissionPercent: Number.isFinite(c) ? Math.min(50, Math.max(0, c)) : 0,
    maxImages: Number.isFinite(m) ? Math.min(10, Math.max(1, m)) : 5,
  };
}

export async function getStoreSettings(): Promise<StoreSettings> {
  try {
    const [row] = await db.select({ value: siteSettings.value }).from(siteSettings).where(eq(siteSettings.key, "store")).limit(1);
    return clampStoreSettings((row?.value as Partial<StoreSettings>) ?? {});
  } catch {
    return STORE_DEFAULTS;
  }
}

/* ------------------------------------------------------------------ */
/* Input hardening                                                      */
/* ------------------------------------------------------------------ */

const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g;

/** Plain text only: strips control / bidi-override characters, collapses whitespace, caps length. */
export function cleanText(raw: unknown, max: number, multiline = false) {
  let v = String(raw ?? "").replace(CONTROL, "");
  v = multiline ? v.replace(/\r\n?/g, "\n").replace(/\n{3,}/g, "\n\n") : v.replace(/\s+/g, " ");
  return v.trim().slice(0, max);
}

export function cleanPhone(raw: unknown) {
  const v = String(raw ?? "").replace(/[^\d+]/g, "");
  return /^\+?\d{8,15}$/.test(v) ? v : "";
}

function storageHosts() {
  const hosts: string[] = [];
  for (const v of [process.env.R2_PUBLIC_URL, process.env.SUPABASE_URL, process.env.NEXT_PUBLIC_SITE_URL]) {
    try {
      if (v) hosts.push(new URL(v).hostname.toLowerCase());
    } catch {
      /* ignore */
    }
  }
  return hosts;
}

const MAX_INLINE_IMAGE = 1_600_000; // ~1.2 MB of image after base64

/**
 * Product photos: an uploaded inline image, a file on our own storage, or a bundled asset.
 * Anything else (arbitrary hosts, svg, javascript:, oversized blobs) is dropped.
 */
export function safeProductImages(raw: unknown, max: number): string[] {
  let list: unknown = raw;
  if (typeof raw === "string") {
    try {
      list = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(list)) return [];
  const hosts = storageHosts();
  const out: string[] = [];
  for (const item of list) {
    if (typeof item !== "string") continue;
    const v = item.trim();
    if (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v) && v.length <= MAX_INLINE_IMAGE) out.push(v);
    else if (/^\/images\/[\w\-./]+\.(jpe?g|png|webp)$/i.test(v) && !v.includes("..")) out.push(v);
    else {
      try {
        const u = new URL(v);
        const host = u.hostname.toLowerCase();
        if (u.protocol === "https:" && !u.username && !u.password && hosts.some((h) => host === h || host.endsWith(`.${h}`))) out.push(u.toString());
      } catch {
        /* not a URL */
      }
    }
    if (out.length >= max) break;
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Queries                                                              */
/* ------------------------------------------------------------------ */

export const sellerFields = { sellerName: users.name, sellerRole: users.role, sellerCity: users.city };

/** Product columns for lists — never the multi-MB `images` payload (photos load via /api/product-image). */
const productListFields = {
  id: products.id,
  sellerId: products.sellerId,
  title: products.title,
  price: products.price,
  category: products.category,
  city: products.city,
  status: products.status,
  likes: products.likes,
  dislikes: products.dislikes,
  commentsCount: products.commentsCount,
  createdAt: products.createdAt,
  imageCount: sql<number>`jsonb_array_length(${products.images})`,
};

export async function listProducts(opts: { q?: string; category?: string; city?: string; limit?: number }) {
  const where = [eq(products.status, "active")];
  const q = cleanText(opts.q, 60);
  if (q) where.push(or(ilike(products.title, `%${q}%`), ilike(products.description, `%${q}%`))!);
  if (opts.category) where.push(eq(products.category, cleanText(opts.category, 40)));
  if (opts.city) where.push(eq(products.city, cleanText(opts.city, 40)));
  return db
    .select({ product: productListFields, ...sellerFields })
    .from(products)
    .innerJoin(users, eq(users.id, products.sellerId))
    .where(and(...where, eq(users.status, "active")))
    .orderBy(desc(products.createdAt), desc(products.id))
    .limit(Math.min(120, Math.max(1, opts.limit ?? 60)));
}

export async function getProduct(id: number) {
  if (!Number.isInteger(id) || id < 1) return null;
  const [row] = await db
    .select({ product: products, ...sellerFields, sellerStatus: users.status, sellerSlug: craftsmen.slug })
    .from(products)
    .innerJoin(users, eq(users.id, products.sellerId))
    .leftJoin(craftsmen, eq(craftsmen.userId, users.id))
    .where(eq(products.id, id))
    .limit(1);
  return row ?? null;
}

export async function getProductComments(productId: number) {
  return db
    .select({ id: productComments.id, body: productComments.body, createdAt: productComments.createdAt, userId: productComments.userId, author: users.name })
    .from(productComments)
    .innerJoin(users, eq(users.id, productComments.userId))
    .where(eq(productComments.productId, productId))
    .orderBy(desc(productComments.createdAt))
    .limit(100);
}

export async function getViewerProductState(productId: number, userId?: number | null) {
  if (!userId) return { reaction: 0, favorite: false };
  const [[r], [f]] = await Promise.all([
    db.select({ value: productReactions.value }).from(productReactions).where(and(eq(productReactions.productId, productId), eq(productReactions.userId, userId))).limit(1),
    db.select({ id: productFavorites.id }).from(productFavorites).where(and(eq(productFavorites.productId, productId), eq(productFavorites.userId, userId))).limit(1),
  ]);
  return { reaction: r?.value ?? 0, favorite: Boolean(f) };
}

export async function getMyStore(userId: number) {
  const [mine, received, placed, favs] = await Promise.all([
    db.select(productListFields).from(products).where(eq(products.sellerId, userId)).orderBy(desc(products.createdAt)).limit(100),
    db.select().from(productOrders).where(eq(productOrders.sellerId, userId)).orderBy(desc(productOrders.createdAt)).limit(100),
    db.select().from(productOrders).where(eq(productOrders.buyerId, userId)).orderBy(desc(productOrders.createdAt)).limit(100),
    db
      .select({ product: productListFields })
      .from(productFavorites)
      .innerJoin(products, eq(products.id, productFavorites.productId))
      .where(and(eq(productFavorites.userId, userId), eq(products.status, "active")))
      .orderBy(desc(productFavorites.createdAt))
      .limit(100),
  ]);
  return { mine, received, placed, favs: favs.map((f) => f.product) };
}

/** Open "hiring" posts a workspace may keep — owner-controlled per plan (default 1). */
export async function hiringQuota(userId: number) {
  const [row] = await db
    .select({ max: plans.maxJobPosts })
    .from(craftsmen)
    .leftJoin(plans, eq(plans.id, craftsmen.planId))
    .where(eq(craftsmen.userId, userId))
    .limit(1);
  const [open] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(jobPosts)
    .where(and(eq(jobPosts.userId, userId), eq(jobPosts.kind, "hiring"), eq(jobPosts.status, "open")));
  return { max: Math.max(0, row?.max ?? 1), used: open?.n ?? 0, isCraftsman: Boolean(row) };
}

export async function listJobs(kind: "hiring" | "seeking", opts: { city?: string; craft?: string } = {}) {
  const where = [eq(jobPosts.kind, kind), eq(jobPosts.status, "open"), eq(users.status, "active")];
  if (opts.city) where.push(eq(jobPosts.city, cleanText(opts.city, 40)));
  if (opts.craft) where.push(eq(jobPosts.craft, cleanText(opts.craft, 40)));
  return db
    .select({ post: jobPosts, author: users.name, authorRole: users.role })
    .from(jobPosts)
    .innerJoin(users, eq(users.id, jobPosts.userId))
    .where(and(...where))
    .orderBy(desc(jobPosts.createdAt))
    .limit(100);
}

/* ------------------------------------------------------------------ */
/* Discount codes                                                       */
/* ------------------------------------------------------------------ */

export function normalizeCode(raw: unknown) {
  return String(raw ?? "").toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 24);
}

/** Expired or fully-used codes are deleted permanently (no soft state kept). */
export async function purgeDeadDiscountCodes() {
  try {
    await db.delete(discountCodes).where(or(lt(discountCodes.expiresAt, new Date()), sql`${discountCodes.uses} >= ${discountCodes.maxUses}`));
  } catch {
    /* table may not exist yet on a cold start */
  }
}

/** Read-only check used by the checkout preview. */
export async function previewDiscount(code: string) {
  const c = normalizeCode(code);
  if (c.length < 4) return null;
  const [row] = await db
    .select({ percent: discountCodes.percent, uses: discountCodes.uses, maxUses: discountCodes.maxUses, expiresAt: discountCodes.expiresAt })
    .from(discountCodes)
    .where(eq(discountCodes.code, c))
    .limit(1);
  if (!row || row.uses >= row.maxUses || row.expiresAt.getTime() <= Date.now()) return null;
  return { code: c, percent: row.percent };
}

/**
 * Atomically consume one use. Returns the percent, or null when the code is unknown, expired or
 * used up. A code that reaches its last use is deleted on the spot.
 */
export async function consumeDiscount(code: string) {
  const c = normalizeCode(code);
  if (c.length < 4) return null;
  const [row] = await db
    .update(discountCodes)
    .set({ uses: sql`${discountCodes.uses} + 1` })
    .where(and(eq(discountCodes.code, c), sql`${discountCodes.uses} < ${discountCodes.maxUses}`, sql`${discountCodes.expiresAt} > now()`))
    .returning({ id: discountCodes.id, percent: discountCodes.percent, uses: discountCodes.uses, maxUses: discountCodes.maxUses });
  if (!row) return null;
  if (row.uses >= row.maxUses) await db.delete(discountCodes).where(eq(discountCodes.id, row.id));
  return { code: c, percent: row.percent };
}

export async function listDiscountCodes() {
  await purgeDeadDiscountCodes();
  return db.select().from(discountCodes).orderBy(desc(discountCodes.createdAt)).limit(200);
}


/** Cacheable URL for product photo `i` (served by /api/product-image — keeps HTML small). */
export function productImageUrl(id: number, i = 0) {
  return `/api/product-image/${id}/${i}`;
}

/** Lightweight rows for the home page (no image payloads, just counts). */
export async function homeProducts(limit = 8) {
  return db
    .select({
      id: products.id,
      title: products.title,
      price: products.price,
      city: products.city,
      likes: products.likes,
      hasImage: sql<boolean>`jsonb_array_length(${products.images}) > 0`,
      sellerName: users.name,
      sellerRole: users.role,
    })
    .from(products)
    .innerJoin(users, eq(users.id, products.sellerId))
    .where(and(eq(products.status, "active"), eq(users.status, "active")))
    .orderBy(desc(products.createdAt), desc(products.id))
    .limit(Math.min(12, Math.max(1, limit)));
}

/** Latest open job posts of one kind for the home page (no phone numbers). */
export async function homeJobs(kind: "hiring" | "seeking", limit = 4) {
  return db
    .select({ id: jobPosts.id, title: jobPosts.title, craft: jobPosts.craft, city: jobPosts.city, createdAt: jobPosts.createdAt, author: users.name })
    .from(jobPosts)
    .innerJoin(users, eq(users.id, jobPosts.userId))
    .where(and(eq(jobPosts.kind, kind), eq(jobPosts.status, "open"), eq(users.status, "active")))
    .orderBy(desc(jobPosts.createdAt))
    .limit(Math.min(8, Math.max(1, limit)));
}
