"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath, revalidateTag } from "next/cache";
import { headers } from "next/headers";
import { db } from "@/db";
import {
  complaints,
  craftsmen,
  craftsmanRequests,
  discountCodes,
  jobSeekers,
  productComments,
  productOrders,
  productReactions,
  productSaves,
  products,
  users,
} from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { logAdminAction, logSecurityEvent } from "@/lib/audit";
import { getAccess, requirePermission, workspaceCraftsmanId } from "@/lib/guard";
import { discountAmount, findUsableCode, openCraftsmanRequestsCount, platformFeeFor } from "@/lib/market";
import { normalizeRole } from "@/lib/permissions";
import { notifyPlatformTeam, notifyUser } from "@/lib/notify";
import { rateLimit } from "@/lib/rate-limit";
import { clientIpFromHeaders, sanitizeText } from "@/lib/security";
import { getSettings } from "@/lib/settings";
import { registerTamper } from "@/lib/tamper";
import { isKnownGovernorate as knownGov } from "@/lib/design";

export type MarketState = { error?: string; ok?: string };

const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();
const num = (fd: FormData, key: string, fallback = 0) => {
  const value = Number(fd.get(key));
  return Number.isFinite(value) ? value : fallback;
};

function mediaList(raw: string, max: number) {
  let parsed: unknown = [];
  try {
    parsed = JSON.parse(raw || "[]");
  } catch {
    parsed = [];
  }
  if (!Array.isArray(parsed)) return [];
  return parsed
    .filter((u): u is string => typeof u === "string" && u.length > 0 && u.length <= 500)
    .filter((u) => u.startsWith("/") ? !u.startsWith("//") : /^https:\/\//i.test(u))
    .slice(0, max);
}

async function deny(kind: string, path: string, detail: string) {
  const user = await getCurrentUser();
  await registerTamper({
    kind: "action.denied",
    path,
    userId: user?.id ?? null,
    role: user?.role ?? null,
    detail,
    ip: clientIpFromHeaders(await headers()),
  });
}

/* ------------------------------------------------------------------ */
/* Products                                                             */
/* ------------------------------------------------------------------ */

/** Publish (or update) a product. Any signed-in craftsman or customer may sell. */
export async function publishProductAction(_prev: MarketState, formData: FormData): Promise<MarketState> {
  const user = await getCurrentUser();
  if (!user) return { error: "لازم تسجّل الدخول الأول عشان تنشر منتج." };
  const ip = clientIpFromHeaders(await headers());
  if (!rateLimit(`product:${user.id}`, 6, 60 * 60_000) || !rateLimit(`product-ip:${ip}`, 20, 60 * 60_000)) {
    return { error: "نشرت منتجات كتير في وقت قصير — استنى شوية." };
  }

  const settings = await getSettings();
  const id = num(formData, "id", 0);
  const title = sanitizeText(str(formData, "title"), 120);
  const description = sanitizeText(str(formData, "description"), 2000);
  const price = Math.min(10_000_000, Math.max(0, Math.round(num(formData, "price", 0))));
  const city = str(formData, "city");
  const area = sanitizeText(str(formData, "area"), 80);
  const images = mediaList(str(formData, "images"), settings.productMaxImages);

  if (title.length < 3) return { error: "اكتب اسم منتج واضح (٣ حروف على الأقل)." };
  if (!images.length) return { error: "ارفع صورة واحدة على الأقل للمنتج." };
  if (city && !knownGov(city)) return { error: "اختار محافظة صحيحة من القائمة." };

  const craftsmanId = await workspaceCraftsmanId(user.id);

  if (id > 0) {
    const [mine] = await db
      .select({ id: products.id })
      .from(products)
      .where(and(eq(products.id, id), eq(products.sellerUserId, user.id)))
      .limit(1);
    if (!mine) {
      await deny("product.edit", `/action:product:${id}`, "editing somebody else's product");
      return { error: "المنتج ده مش بتاعك." };
    }
    await db
      .update(products)
      .set({ title, description, price, city, area, images, updatedAt: new Date() })
      .where(eq(products.id, mine.id));
    revalidateTag("market", "max");
    revalidatePath("/products");
    return { ok: "تم تحديث المنتج." };
  }

  const [created] = await db
    .insert(products)
    .values({
      sellerUserId: user.id,
      craftsmanId: craftsmanId ?? null,
      title,
      description,
      price,
      city,
      area,
      images,
      status: "active",
    })
    .returning({ id: products.id });

  await notifyPlatformTeam({
    permission: "market.manage",
    type: "system",
    title: "منتج جديد في السوق",
    body: `${user.name} نشر «${title}»${price ? ` بـ ${price} ج.م` : ""}.`,
    link: `/products/${created.id}`,
  });
  revalidateTag("market", "max");
  revalidatePath("/products");
  return { ok: "تم نشر المنتج في السوق." };
}

/** Seller deletes their own product; the team may delete any offending one. */
export async function deleteProductAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  const id = num(formData, "id", 0);
  if (id <= 0) return;
  const access = await getAccess();
  const isTeam = !!access && access.permissions.has("market.manage");

  const [row] = await db.select().from(products).where(eq(products.id, id)).limit(1);
  if (!row) return;
  if (row.sellerUserId !== user.id && !isTeam) {
    await deny("product.delete", `/action:product:${id}`, "deleting somebody else's product");
    return;
  }
  if (!rateLimit(`product-del:${user.id}`, 20, 60_000)) return;

  await db.delete(products).where(eq(products.id, id));
  if (isTeam && row.sellerUserId !== user.id) {
    await logAdminAction({
      actorId: user.id,
      actorRole: access!.role,
      action: "product.delete_by_team",
      targetType: "product",
      targetId: id,
      meta: { seller: row.sellerUserId, title: row.title },
    });
    await notifyUser(row.sellerUserId, {
      type: "system",
      title: "تم حذف منتجك من السوق",
      body: `«${row.title}» اتحذف بقرار الإدارة. لو شايف إن ده خطأ ابعت شكوى من صفحة الشكاوي.`,
      link: "/complaints",
    });
  }
  revalidateTag("market", "max");
  revalidatePath("/products");
  return;
}

/** Owner moderation: hide an offending product without deleting it. */
export async function hideProductAction(formData: FormData) {
  const access = await requirePermission("market.manage");
  const id = num(formData, "id", 0);
  const [row] = await db.select().from(products).where(eq(products.id, id)).limit(1);
  if (!row) return;
  await db
    .update(products)
    .set({ status: row.status === "hidden" ? "active" : "hidden", updatedAt: new Date() })
    .where(eq(products.id, id));
  await logAdminAction({
    actorId: access.user.id,
    actorRole: access.role,
    action: row.status === "hidden" ? "product.unhide" : "product.hide",
    targetType: "product",
    targetId: id,
  });
  revalidateTag("market", "max");
  revalidatePath("/products");
}

/** One reaction per user: like or dislike, toggled. */
export async function reactProductAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) return;
  const id = num(formData, "id", 0);
  const kind = str(formData, "kind") === "dislike" ? "dislike" : "like";
  if (id <= 0 || !rateLimit(`react:${user.id}`, 30, 60_000)) return;

  const [product] = await db
    .select({ id: products.id, sellerUserId: products.sellerUserId })
    .from(products)
    .where(and(eq(products.id, id), eq(products.status, "active")))
    .limit(1);
  if (!product) return;

  const [existing] = await db
    .select()
    .from(productReactions)
    .where(and(eq(productReactions.productId, id), eq(productReactions.userId, user.id)))
    .limit(1);

  if (existing) {
    if (existing.kind === kind) {
      await db.delete(productReactions).where(eq(productReactions.id, existing.id));
      await db
        .update(products)
        .set({ [kind === "like" ? "likes" : "dislikes"]: sql`${
          kind === "like" ? products.likes : products.dislikes
        } - 1` })
        .where(eq(products.id, id));
    } else {
      await db.update(productReactions).set({ kind }).where(eq(productReactions.id, existing.id));
      await db
        .update(products)
        .set({
          likes: sql`${products.likes} + ${kind === "like" ? 1 : -1}`,
          dislikes: sql`${products.dislikes} + ${kind === "like" ? -1 : 1}`,
        })
        .where(eq(products.id, id));
    }
  } else {
    await db.insert(productReactions).values({ productId: id, userId: user.id, kind });
    await db
      .update(products)
      .set({ [kind === "like" ? "likes" : "dislikes"]: sql`${
        kind === "like" ? products.likes : products.dislikes
      } + 1` })
      .where(eq(products.id, id));
  }
  revalidatePath(`/products/${id}`);
}

/** Public comment on a product (owner can hide/delete any of them). */
export async function commentProductAction(_prev: MarketState, formData: FormData): Promise<MarketState> {
  const user = await getCurrentUser();
  if (!user) return { error: "سجّل الدخول عشان تعلّق." };
  const id = num(formData, "id", 0);
  const body = sanitizeText(str(formData, "body"), 500);
  if (id <= 0 || body.length < 2) return { error: "اكتب تعليق واضح." };
  if (!rateLimit(`comment:${user.id}`, 5, 60_000)) return { error: "علّقت كتير في دقيقة — استنى شوية." };

  const [product] = await db
    .select({ id: products.id, sellerUserId: products.sellerUserId, title: products.title })
    .from(products)
    .where(and(eq(products.id, id), eq(products.status, "active")))
    .limit(1);
  if (!product) return { error: "المنتج مش متاح." };

  await db.insert(productComments).values({ productId: id, userId: user.id, body });
  await db
    .update(products)
    .set({ commentsCount: sql`${products.commentsCount} + 1` })
    .where(eq(products.id, id));
  await notifyUser(product.sellerUserId, {
    type: "system",
    title: "تعليق جديد على منتجك",
    body: `${user.name} علّق على «${product.title}».`,
    link: `/products/${id}`,
  });
  revalidatePath(`/products/${id}`);
  return { ok: "تم نشر تعليقك." };
}

export async function deleteCommentAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) return;
  const id = num(formData, "id", 0);
  const access = await getAccess();
  const isTeam = !!access && access.permissions.has("market.manage");
  const [row] = await db.select().from(productComments).where(eq(productComments.id, id)).limit(1);
  if (!row) return;
  if (row.userId !== user.id && !isTeam) {
    await deny("comment.delete", `/action:comment:${id}`, "deleting somebody else's comment");
    return;
  }
  await db.delete(productComments).where(eq(productComments.id, id));
  await db
    .update(products)
    .set({ commentsCount: sql`greatest(${products.commentsCount} - 1, 0)` })
    .where(eq(products.id, row.productId));
  revalidatePath(`/products/${row.productId}`);
}

/** Save / unsave a product to the viewer's favourites. */
export async function saveProductAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) return;
  const id = num(formData, "id", 0);
  if (id <= 0 || !rateLimit(`save:${user.id}`, 30, 60_000)) return;
  const [existing] = await db
    .select()
    .from(productSaves)
    .where(and(eq(productSaves.productId, id), eq(productSaves.userId, user.id)))
    .limit(1);
  if (existing) await db.delete(productSaves).where(eq(productSaves.id, existing.id));
  else await db.insert(productSaves).values({ productId: id, userId: user.id });
  revalidatePath(`/products/${id}`);
  revalidatePath("/account");
}

/** Buy: records the order, splits the platform profit, tells the seller and the owner. */
export async function buyProductAction(_prev: MarketState, formData: FormData): Promise<MarketState> {
  const user = await getCurrentUser();
  if (!user) return { error: "سجّل الدخول عشان تشتري." };
  const ip = clientIpFromHeaders(await headers());
  if (!rateLimit(`buy:${user.id}`, 6, 60_000) || !rateLimit(`buy-ip:${ip}`, 20, 60_000)) {
    return { error: "طلبات شراء كتير في دقيقة — استنى شوية." };
  }
  const id = num(formData, "id", 0);
  const buyerName = sanitizeText(str(formData, "buyerName") || user.name, 80);
  const buyerPhone = sanitizeText(str(formData, "buyerPhone") || user.phone, 20);
  const note = sanitizeText(str(formData, "note"), 400);
  if (!buyerPhone) return { error: "اكتب رقم موبايل يصلح للتواصل." };

  const [product] = await db
    .select()
    .from(products)
    .where(and(eq(products.id, id), eq(products.status, "active")))
    .limit(1);
  if (!product) return { error: "المنتج مش متاح دلوقتي." };
  if (product.sellerUserId === user.id) return { error: "ده منتجك — ماتنفعش تشتريه." };

  const settings = await getSettings();
  const { fee, net } = platformFeeFor(product.price, settings.productProfitPct);
  await db.insert(productOrders).values({
    productId: id,
    buyerUserId: user.id,
    buyerName,
    buyerPhone,
    note,
    price: product.price,
    platformFee: fee,
    sellerNet: net,
  });
  await notifyUser(product.sellerUserId, {
    type: "request",
    title: "طلب شراء جديد لمنتجك",
    body: `${buyerName} طلب «${product.title}» — كلمه على ${buyerPhone}.`,
    link: `/products/${id}`,
  });
  await notifyPlatformTeam({
    permission: "market.manage",
    type: "system",
    title: "عملية شراء في سوق المنتجات",
    body: `«${product.title}» بـ ${product.price} ج.م (ربح المنصة ${fee} ج.م).`,
    link: "/dashboard/market-products",
  });
  revalidatePath(`/products/${id}`);
  return { ok: "تم تسجيل طلب الشراء — البائع هيتواصل معاك." };
}

/* ------------------------------------------------------------------ */
/* Complaints & suggestions                                             */
/* ------------------------------------------------------------------ */

export async function submitComplaintAction(_prev: MarketState, formData: FormData): Promise<MarketState> {
  const ip = clientIpFromHeaders(await headers());
  const user = await getCurrentUser();
  if (!rateLimit(`complaint:${ip}`, 3, 60 * 60_000)) {
    return { error: "بعتّ رسائل كتير — جرّب تاني بعد شوية." };
  }
  const kind = str(formData, "kind") === "suggestion" ? "suggestion" : "complaint";
  const name = sanitizeText(str(formData, "name") || user?.name || "", 80);
  const phone = sanitizeText(str(formData, "phone") || user?.phone || "", 20);
  const subject = sanitizeText(str(formData, "subject"), 120);
  const body = sanitizeText(str(formData, "body"), 2000);
  if (subject.length < 3 || body.length < 10) return { error: "اكتب عنوان وتفاصيل أوضح." };
  if (!phone) return { error: "اكتب رقم تواصل عشان نرد عليك." };

  await db.insert(complaints).values({
    userId: user?.id ?? null,
    kind,
    name,
    phone,
    subject,
    body,
    ip: ip.slice(0, 60),
  });
  await notifyPlatformTeam({
    permission: "support.manage",
    type: "system",
    title: kind === "suggestion" ? "اقتراح جديد وصل" : "شكوى جديدة وصلت",
    body: `${name || "زائر"} — ${subject}`,
    link: "/dashboard/support",
  });
  return { ok: "وصلتنا رسالتك — فريق المنصة هيراجعها ويرد عليك." };
}

export async function updateComplaintAction(formData: FormData) {
  const access = await requirePermission("support.manage");
  const id = num(formData, "id", 0);
  const status = ["open", "reviewed", "closed"].includes(str(formData, "status"))
    ? str(formData, "status")
    : "open";
  const adminNote = sanitizeText(str(formData, "adminNote"), 500);
  await db
    .update(complaints)
    .set({ status, adminNote })
    .where(eq(complaints.id, id));
  await logAdminAction({
    actorId: access.user.id,
    actorRole: access.role,
    action: "complaint.update",
    targetType: "complaint",
    targetId: id,
    meta: { status },
  });
  revalidatePath("/dashboard/support");
}

export async function deleteComplaintAction(formData: FormData) {
  const access = await requirePermission("support.manage");
  const id = num(formData, "id", 0);
  await db.delete(complaints).where(eq(complaints.id, id));
  await logAdminAction({
    actorId: access.user.id,
    actorRole: access.role,
    action: "complaint.delete",
    targetType: "complaint",
    targetId: id,
  });
  revalidatePath("/dashboard/support");
}

/* ------------------------------------------------------------------ */
/* Job seekers (حرفي أو شاب يبحث عن عمل)                                 */
/* ------------------------------------------------------------------ */

export async function addJobSeekerAction(_prev: MarketState, formData: FormData): Promise<MarketState> {
  const user = await getCurrentUser();
  if (!user) return { error: "سجّل الدخول عشان تنشر إنك بتدور على شغل." };
  if (!rateLimit(`job:${user.id}`, 5, 60 * 60_000)) return { error: "محاولات كتير — استنى شوية." };

  const name = sanitizeText(str(formData, "name") || user.name, 80);
  const phone = sanitizeText(str(formData, "phone") || user.phone, 20);
  const craft = sanitizeText(str(formData, "craft"), 60);
  const city = str(formData, "city");
  const area = sanitizeText(str(formData, "area"), 80);
  const experienceYears = Math.min(60, Math.max(0, Math.round(num(formData, "experienceYears", 0))));
  const note = sanitizeText(str(formData, "note"), 600);
  if (name.length < 3 || !phone) return { error: "اكتب اسمك ورقم موبايلك." };
  if (city && !knownGov(city)) return { error: "اختار محافظة صحيحة." };

  const [existing] = await db.select().from(jobSeekers).where(eq(jobSeekers.userId, user.id)).limit(1);
  const values = { name, phone, craft, city, area, experienceYears, note, status: "active" as const };
  if (existing) await db.update(jobSeekers).set(values).where(eq(jobSeekers.id, existing.id));
  else await db.insert(jobSeekers).values({ ...values, userId: user.id });

  await notifyPlatformTeam({
    permission: "support.manage",
    type: "system",
    title: "باحث جديد عن عمل",
    body: `${name}${craft ? ` — ${craft}` : ""}${city ? ` في ${city}` : ""}.`,
    link: "/dashboard/support",
  });
  revalidatePath("/jobs");
  return { ok: "تم نشر بياناتك في قائمة الباحثين عن عمل." };
}

export async function removeJobSeekerAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) return;
  const id = num(formData, "id", 0);
  const access = await getAccess();
  const isTeam = !!access && access.permissions.has("support.manage");
  const [row] = await db.select().from(jobSeekers).where(eq(jobSeekers.id, id)).limit(1);
  if (!row) return;
  if (row.userId !== user.id && !isTeam) {
    await deny("job.delete", `/action:job:${id}`, "deleting somebody else's job card");
    return;
  }
  await db.delete(jobSeekers).where(eq(jobSeekers.id, id));
  revalidatePath("/jobs");
  revalidatePath("/dashboard/support");
}

/* ------------------------------------------------------------------ */
/* Craftsman → craftsman requests (limited by the subscription plan)     */
/* ------------------------------------------------------------------ */

export async function createCraftsmanRequestAction(
  _prev: MarketState,
  formData: FormData,
): Promise<MarketState> {
  const user = await getCurrentUser();
  if (!user) return { error: "سجّل الدخول الأول." };
  const craftsmanId = await workspaceCraftsmanId(user.id);
  if (!craftsmanId) return { error: "الطلبات دي متاحة للحرفيين أصحاب الورش المفعّلة." };
  if (!rateLimit(`creq:${user.id}`, 5, 60 * 60_000)) return { error: "محاولات كتير — استنى شوية." };

  const [craftsman] = await db
    .select({ id: craftsmen.id, planId: craftsmen.planId, name: craftsmen.name })
    .from(craftsmen)
    .where(eq(craftsmen.id, craftsmanId))
    .limit(1);
  if (!craftsman) return { error: "ملفك مش موجود." };

  // the owner sets how many open requests each plan may have
  const [plan] = await db
    .select({ maxCraftsmanRequests: sql<number>`coalesce(max_craftsman_requests, 3)` })
    .from(sql`(select * from plans where id = ${craftsman.planId}) as plans`)
    .limit(1);
  const allowedOpen = Math.max(0, Number(plan?.maxCraftsmanRequests ?? 3));
  const open = await openCraftsmanRequestsCount(craftsmanId);
  if (open >= allowedOpen) {
    return {
      error: `باقتك بتسمح بـ ${allowedOpen} طلبات مفتوحة في نفس الوقت (عندك ${open}). اقفل طلب أو رقِّ باقتك.`,
    };
  }

  const title = sanitizeText(str(formData, "title"), 120);
  const craft = sanitizeText(str(formData, "craft"), 60);
  const city = str(formData, "city");
  const area = sanitizeText(str(formData, "area"), 80);
  const specs = sanitizeText(str(formData, "specs"), 1500); // empty = عامه
  const budgetMin = Math.max(0, Math.round(num(formData, "budgetMin", 0)));
  const budgetMax = Math.max(budgetMin, Math.round(num(formData, "budgetMax", 0)));
  if (title.length < 3) return { error: "اكتب عنوان واضح للطلب." };
  if (city && !knownGov(city)) return { error: "اختار محافظة صحيحة." };

  await db.insert(craftsmanRequests).values({
    craftsmanId,
    userId: user.id,
    title,
    craft,
    city,
    area,
    specs,
    budgetMin,
    budgetMax,
  });
  await notifyPlatformTeam({
    permission: "market.manage",
    type: "system",
    title: "طلب حرفي جديد من حرفي",
    body: `${craftsman.name} — ${title}${specs ? "" : " (عام بدون مواصفات)"}.`,
    link: "/dashboard/market-products",
  });
  revalidatePath("/dashboard/craftsman-requests");
  revalidatePath("/craftsman-requests");
  return { ok: specs ? "تم نشر الطلب بالمواصفات." : "تم نشر الطلب كطلب عام." };
}

export async function deleteCraftsmanRequestAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  const id = num(formData, "id", 0);
  const access = await getAccess();
  const isTeam = !!access && access.permissions.has("market.manage");
  const [row] = await db.select().from(craftsmanRequests).where(eq(craftsmanRequests.id, id)).limit(1);
  if (!row) return;
  if (row.userId !== user.id && !isTeam) {
    await deny("creq.delete", `/action:craftsman-request:${id}`, "deleting somebody else's request");
    return;
  }
  await db.delete(craftsmanRequests).where(eq(craftsmanRequests.id, id));
  revalidatePath("/dashboard/craftsman-requests");
  revalidatePath("/craftsman-requests");
  return;
}

/* ------------------------------------------------------------------ */
/* Discount codes (owner creates, spent/expired ones are deleted for good) */
/* ------------------------------------------------------------------ */

export async function createDiscountCodeAction(_prev: MarketState, formData: FormData): Promise<MarketState> {
  const access = await requirePermission("payments.manage");
  const raw = str(formData, "code").toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 24);
  if (raw.length < 4) return { error: "الكود لازم يكون ٤ حروف/أرقام على الأقل." };
  const kind = str(formData, "kind") === "amount" ? "amount" : "percent";
  const value = Math.round(num(formData, "value", 0));
  const maxUses = Math.min(100_000, Math.max(1, Math.round(num(formData, "maxUses", 1))));
  const days = Math.min(365, Math.max(1, Math.round(num(formData, "days", 30))));
  const planSlug = str(formData, "planSlug").slice(0, 40);
  if (value <= 0 || (kind === "percent" && value > 90)) return { error: "قيمة الخصم غير صحيحة." };

  const [dupe] = await db.select().from(discountCodes).where(eq(discountCodes.code, raw)).limit(1);
  if (dupe) return { error: "الكود ده موجود بالفعل." };

  await db.insert(discountCodes).values({
    code: raw,
    kind,
    value,
    maxUses,
    planSlug,
    expiresAt: new Date(Date.now() + days * 86_400_000),
    createdBy: access.user.id,
  });
  await logAdminAction({
    actorId: access.user.id,
    actorRole: access.role,
    action: "discount.create",
    targetType: "discount_code",
    targetId: raw,
    meta: { kind, value, maxUses, days, planSlug },
  });
  revalidatePath("/dashboard/codes");
  return { ok: `تم إنشاء الكود ${raw}.` };
}

export async function deleteDiscountCodeAction(formData: FormData): Promise<void> {
  const access = await requirePermission("payments.manage");
  const raw = str(formData, "code").toUpperCase().slice(0, 24);
  await db.delete(discountCodes).where(eq(discountCodes.code, raw));
  await logAdminAction({
    actorId: access.user.id,
    actorRole: access.role,
    action: "discount.delete",
    targetType: "discount_code",
    targetId: raw,
  });
  revalidatePath("/dashboard/codes");
  return;
}

/** Used by the checkout form: validates a code and returns the discount preview. */
export async function previewDiscountAction(_prev: MarketState, formData: FormData): Promise<MarketState> {
  const code = str(formData, "code");
  const planSlug = str(formData, "plan");
  const price = Math.max(0, Math.round(num(formData, "price", 0)));
  const row = await findUsableCode(code, planSlug);
  if (!row) return { error: "الكود غير صالح أو خلص أو انتهت مدته." };
  const off = discountAmount(row, price);
  return { ok: `خصم ${off.toLocaleString("ar-EG-u-nu-latn")} ج.م — الإجمالي ${(price - off).toLocaleString("ar-EG-u-nu-latn")} ج.م.` };
}

/* ------------------------------------------------------------------ */
/* Owner: delete a craftsman account (hard delete, audited)              */
/* ------------------------------------------------------------------ */

export async function deleteCraftsmanAccountAction(formData: FormData): Promise<void> {
  const access = await requirePermission("users.manage");
  const id = num(formData, "id", 0);
  if (id <= 0) return;
  if (id === access.user.id) return;
  if (!rateLimit(`acct-del:${access.user.id}`, 5, 60_000)) return;

  const [row] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  if (!row) return;
  if (normalizeRole(row.role) === "owner") {
    await logSecurityEvent({
      type: "request.denied",
      severity: "critical",
      userId: access.user.id,
      path: "/action:users.manage",
      message: "attempt to delete an owner account",
    });
    return;
  }

  await db.delete(users).where(eq(users.id, id)); // cascade: sessions, products, saves, notifications…
  await logAdminAction({
    actorId: access.user.id,
    actorRole: access.role,
    action: "account.delete",
    targetType: "user",
    targetId: id,
    meta: { email: row.email, role: row.role },
  });
  await notifyPlatformTeam({
    permission: "users.manage",
    type: "system",
    title: "تم حذف حساب",
    body: `${row.name} (${row.email}) — الحذف تم بواسطة ${access.user.name ?? "الإدارة"}.`,
    link: "/dashboard/users",
  });
  revalidatePath("/dashboard/users");
  revalidateTag("market", "max");
  revalidateTag("directory", { expire: 0 });
  return;
}
