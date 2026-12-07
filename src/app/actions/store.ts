"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath, revalidateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import {
  complaints,
  craftsmen,
  discountCodes,
  jobPosts,
  productComments,
  productFavorites,
  productOrders,
  productReactions,
  products,
  siteSettings,
  users,
} from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { logAdminAction } from "@/lib/audit";
import { canAccess, requirePermission, workspaceCraftsmanId } from "@/lib/guard";
import { normalizeRole } from "@/lib/permissions";
import { notifyPlatformTeam, notifyUser } from "@/lib/notify";
import { rateLimit } from "@/lib/rate-limit";
import { clientIpFromHeaders } from "@/lib/security";
import {
  cleanPhone,
  cleanText,
  clampStoreSettings,
  getStoreSettings,
  hiringQuota,
  normalizeCode,
  previewDiscount,
  safeProductImages,
} from "@/lib/store";
import { registerTamper } from "@/lib/tamper";

export type StoreState = { error?: string; ok?: string };

async function ip() {
  try {
    return clientIpFromHeaders(await headers());
  } catch {
    return "";
  }
}

/** Signed-in, active member (customer, craftsman or team) — or null. */
async function member() {
  const user = await getCurrentUser();
  return user && user.status === "active" ? user : null;
}

/** Counted as a tampering strike: someone tried to act on another member's content. */
async function tamper(userId: number, role: string, path: string, detail: string) {
  await registerTamper({ kind: "action.denied", path, userId, role, detail, ip: await ip() });
}

/**
 * Server actions are public HTTP endpoints. A payload that isn't a real FormData can only come
 * from a hand-crafted request — reject it and count it as a tampering strike.
 */
async function realForm(fd: unknown): Promise<boolean> {
  if (fd instanceof FormData) return true;
  const user = await getCurrentUser().catch(() => null);
  await registerTamper({ kind: "payload.invalid", path: "/action:store", userId: user?.id ?? null, role: user?.role ?? null, detail: "malformed server action payload", ip: await ip() });
  return false;
}

const id = (fd: FormData, key = "id") => {
  const n = Number(fd.get(key));
  return Number.isInteger(n) && n > 0 ? n : 0;
};

/* ============================== products ============================== */


/**
 * A platform-only account (the owner / staff without a workshop) moderates the store, it does
 * not sell in it. Publishing products or posting jobs requires a real craftsman/member account.
 */
async function platformAccount(user: { id: number; role: string }) {
  if (normalizeRole(user.role) === "craftsman" || normalizeRole(user.role) === "customer") return false;
  return !(await workspaceCraftsmanId(user.id));
}
export async function createProductAction(_prev: StoreState, fd: FormData): Promise<StoreState> {
  if (!(await realForm(fd))) return { error: "طلب غير صالح." };
  const user = await member();
  if (!user) return { error: "لازم تسجّل دخولك الأول عشان تنشر منتج." };
  if (await platformAccount(user)) return { error: "حساب الإدارة بيراقب المتجر ومش بينشر فيه." };
  if (!rateLimit(`product-new:${user.id}`, 6, 60 * 60_000) || !rateLimit(`product-new-ip:${await ip()}`, 12, 60 * 60_000))
    return { error: "نشرت منتجات كتير في وقت قصير — حاول بعد شوية." };
  const settings = await getStoreSettings();
  const title = cleanText(fd.get("title"), 100);
  const description = cleanText(fd.get("description"), 2000, true);
  const price = Math.round(Number(fd.get("price")));
  const category = cleanText(fd.get("category"), 40);
  const city = cleanText(fd.get("city"), 40);
  const images = safeProductImages(fd.get("images"), settings.maxImages);
  if (title.length < 3) return { error: "اكتب اسم واضح للمنتج (3 حروف على الأقل)." };
  if (!Number.isFinite(price) || price < 1 || price > 10_000_000) return { error: "اكتب سعر صحيح بالجنيه." };
  if (!images.length) return { error: "ارفع صورة واحدة على الأقل للمنتج." };
  const [active] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(products)
    .where(and(eq(products.sellerId, user.id), eq(products.status, "active")));
  if ((active?.n ?? 0) >= 40) return { error: "وصلت للحد الأقصى للمنتجات المعروضة (40). احذف منتج قديم الأول." };
  const [created] = await db
    .insert(products)
    .values({ sellerId: user.id, title, description, price, category, city, images })
    .returning({ id: products.id });
  await notifyPlatformTeam({
    permission: "reports.manage",
    type: "activity",
    title: "منتج جديد في المتجر",
    body: `${user.name} نشر «${title}» بسعر ${price.toLocaleString("ar-EG")} ج.م`,
    link: `/shop/${created.id}`,
  });
  revalidateTag("store", { expire: 0 });
  revalidatePath("/shop");
  redirect(`/shop/${created.id}`);
}

/** Seller removes their product — or the platform team removes an abusive one. */
export async function deleteProductAction(fd: FormData) {
  if (!(await realForm(fd))) return;
  const user = await member();
  if (!user) redirect("/login");
  const pid = id(fd);
  const [row] = await db.select({ sellerId: products.sellerId, title: products.title }).from(products).where(eq(products.id, pid)).limit(1);
  if (!row) return;
  const moderator = (await canAccess("reports.manage")).allowed;
  if (row.sellerId !== user.id && !moderator) return tamper(user.id, user.role, `/shop/${pid}#delete`, "delete someone else's product");
  await db.delete(products).where(eq(products.id, pid));
  if (row.sellerId !== user.id) {
    await logAdminAction({ actorId: user.id, actorRole: user.role, action: "product.delete", targetType: "product", targetId: pid, meta: { title: row.title } });
    await notifyUser(row.sellerId, { type: "system", title: "تم حذف منتج لك", body: `منتج «${row.title}» اتحذف لمخالفته سياسة المتجر.`, link: "/shop/mine" });
  }
  revalidateTag("store", { expire: 0 });
  revalidatePath("/shop");
  revalidatePath("/shop/mine");
  revalidatePath("/dashboard/store");
  if (fd.get("back") === "shop") redirect("/shop/mine");
}

export async function toggleSoldAction(fd: FormData) {
  if (!(await realForm(fd))) return;
  const user = await member();
  if (!user) redirect("/login");
  const pid = id(fd);
  const [row] = await db.select({ sellerId: products.sellerId, status: products.status }).from(products).where(eq(products.id, pid)).limit(1);
  if (!row) return;
  if (row.sellerId !== user.id) return tamper(user.id, user.role, `/shop/${pid}#sold`, "edit someone else's product");
  if (row.status === "hidden") return;
  await db.update(products).set({ status: row.status === "sold" ? "active" : "sold" }).where(eq(products.id, pid));
  revalidatePath(`/shop/${pid}`);
  revalidateTag("store", { expire: 0 });
  revalidatePath("/shop/mine");
  revalidatePath("/shop");
}

export async function reactProductAction(fd: FormData) {
  if (!(await realForm(fd))) return;
  const user = await member();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/shop/${id(fd, "productId")}`)}`);
  if (!rateLimit(`react:${user.id}`, 60, 60_000)) return;
  const pid = id(fd, "productId");
  const value = Number(fd.get("value")) === -1 ? -1 : 1;
  const [p] = await db.select({ id: products.id }).from(products).where(and(eq(products.id, pid), eq(products.status, "active"))).limit(1);
  if (!p) return;
  const [existing] = await db
    .select({ id: productReactions.id, value: productReactions.value })
    .from(productReactions)
    .where(and(eq(productReactions.productId, pid), eq(productReactions.userId, user.id)))
    .limit(1);
  if (existing?.value === value) await db.delete(productReactions).where(eq(productReactions.id, existing.id));
  else if (existing) await db.update(productReactions).set({ value }).where(eq(productReactions.id, existing.id));
  else await db.insert(productReactions).values({ productId: pid, userId: user.id, value }).onConflictDoNothing();
  // counts recomputed from the source of truth (no drift, no double counting)
  await db
    .update(products)
    .set({
      likes: sql`(select count(*) from product_reactions where product_id = ${pid} and value = 1)`,
      dislikes: sql`(select count(*) from product_reactions where product_id = ${pid} and value = -1)`,
    })
    .where(eq(products.id, pid));
  revalidatePath(`/shop/${pid}`);
  revalidateTag("store", "max");
}

export async function favoriteProductAction(fd: FormData) {
  if (!(await realForm(fd))) return;
  const user = await member();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/shop/${id(fd, "productId")}`)}`);
  if (!rateLimit(`pfav:${user.id}`, 60, 60_000)) return;
  const pid = id(fd, "productId");
  const removed = await db
    .delete(productFavorites)
    .where(and(eq(productFavorites.productId, pid), eq(productFavorites.userId, user.id)))
    .returning({ id: productFavorites.id });
  if (!removed.length) {
    const [p] = await db.select({ id: products.id }).from(products).where(and(eq(products.id, pid), eq(products.status, "active"))).limit(1);
    if (p) await db.insert(productFavorites).values({ productId: pid, userId: user.id }).onConflictDoNothing();
  }
  revalidatePath(`/shop/${pid}`);
  revalidatePath("/shop/mine");
}

export async function commentProductAction(_prev: StoreState, fd: FormData): Promise<StoreState> {
  if (!(await realForm(fd))) return { error: "طلب غير صالح." };
  const user = await member();
  if (!user) return { error: "سجّل دخولك عشان تعلّق." };
  if (!rateLimit(`pcomment:${user.id}`, 8, 60_000) || !rateLimit(`pcomment-day:${user.id}`, 80, 24 * 60 * 60_000))
    return { error: "تعليقات كتير في وقت قصير — استنى شوية." };
  const pid = id(fd, "productId");
  const body = cleanText(fd.get("body"), 500, true);
  if (body.length < 2) return { error: "اكتب تعليقك الأول." };
  const [p] = await db.select({ sellerId: products.sellerId, title: products.title }).from(products).where(and(eq(products.id, pid), eq(products.status, "active"))).limit(1);
  if (!p) return { error: "المنتج مش متاح." };
  await db.insert(productComments).values({ productId: pid, userId: user.id, body });
  await db.update(products).set({ commentsCount: sql`${products.commentsCount} + 1` }).where(eq(products.id, pid));
  if (p.sellerId !== user.id)
    await notifyUser(p.sellerId, { type: "activity", title: "تعليق جديد على منتجك", body: `${user.name}: ${body.slice(0, 80)}`, link: `/shop/${pid}#comments` });
  revalidatePath(`/shop/${pid}`);
  return { ok: "تم نشر تعليقك" };
}

/** The comment's author, the product's seller or a moderator. */
export async function deleteCommentAction(fd: FormData) {
  if (!(await realForm(fd))) return;
  const user = await member();
  if (!user) redirect("/login");
  const cid = id(fd);
  const [c] = await db
    .select({ userId: productComments.userId, productId: productComments.productId, sellerId: products.sellerId })
    .from(productComments)
    .innerJoin(products, eq(products.id, productComments.productId))
    .where(eq(productComments.id, cid))
    .limit(1);
  if (!c) return;
  const allowed = c.userId === user.id || c.sellerId === user.id || (await canAccess("reports.manage")).allowed;
  if (!allowed) return tamper(user.id, user.role, `/shop/${c.productId}#comment`, "delete someone else's comment");
  await db.delete(productComments).where(eq(productComments.id, cid));
  await db
    .update(products)
    .set({ commentsCount: sql`(select count(*) from product_comments where product_id = ${c.productId})` })
    .where(eq(products.id, c.productId));
  revalidatePath(`/shop/${c.productId}`);
}

export async function orderProductAction(_prev: StoreState, fd: FormData): Promise<StoreState> {
  if (!(await realForm(fd))) return { error: "طلب غير صالح." };
  const user = await member();
  if (!user) return { error: "سجّل دخولك عشان تطلب الشراء." };
  if (!rateLimit(`porder:${user.id}`, 6, 10 * 60_000)) return { error: "طلبات كتير — حاول بعد شوية." };
  const pid = id(fd, "productId");
  const quantity = Math.min(20, Math.max(1, Math.round(Number(fd.get("quantity")) || 1)));
  const phone = cleanPhone(fd.get("phone"));
  const note = cleanText(fd.get("note"), 300, true);
  if (!phone) return { error: "اكتب رقم موبايل صحيح عشان البائع يتواصل معاك." };
  const [p] = await db
    .select({ sellerId: products.sellerId, title: products.title, price: products.price, status: products.status })
    .from(products)
    .where(eq(products.id, pid))
    .limit(1);
  if (!p || p.status !== "active") return { error: "المنتج مش متاح للشراء دلوقتي." };
  if (p.sellerId === user.id) return { error: "ده منتجك أنت." };
  const { commissionPercent } = await getStoreSettings();
  const total = p.price * quantity;
  const commissionAmount = Math.round((total * commissionPercent) / 100);
  await db.insert(productOrders).values({
    productId: pid,
    buyerId: user.id,
    sellerId: p.sellerId,
    productTitle: p.title,
    quantity,
    unitPrice: p.price, // server-side price — the client can never set it
    commissionPercent,
    commissionAmount,
    phone,
    note,
  });
  await notifyUser(p.sellerId, {
    type: "request",
    title: "طلب شراء جديد",
    body: `${user.name} عايز ${quantity.toLocaleString("ar-EG")} × «${p.title}» — موبايل ${phone}`,
    link: "/shop/mine#orders",
  });
  await notifyPlatformTeam({
    permission: "payments.manage",
    type: "activity",
    title: "طلب شراء في المتجر",
    body: `«${p.title}» × ${quantity} — ${total.toLocaleString("ar-EG")} ج.م${commissionAmount ? ` • عمولة ${commissionAmount.toLocaleString("ar-EG")} ج.م` : ""}`,
    link: "/dashboard/store",
  });
  revalidatePath("/shop/mine");
  return { ok: "تم إرسال طلب الشراء — البائع هيتواصل معاك." };
}

export async function updateOrderStatusAction(fd: FormData) {
  if (!(await realForm(fd))) return;
  const user = await member();
  if (!user) redirect("/login");
  const oid = id(fd);
  const status = String(fd.get("status") ?? "");
  if (!["new", "contacted", "done", "cancelled"].includes(status)) return;
  const [o] = await db.select({ sellerId: productOrders.sellerId, buyerId: productOrders.buyerId, title: productOrders.productTitle }).from(productOrders).where(eq(productOrders.id, oid)).limit(1);
  if (!o) return;
  if (o.sellerId !== user.id) return tamper(user.id, user.role, "/shop/mine#order", "update someone else's order");
  await db.update(productOrders).set({ status }).where(eq(productOrders.id, oid));
  const label = status === "contacted" ? "تم التواصل" : status === "done" ? "تم البيع" : status === "cancelled" ? "اتلغى" : "جديد";
  await notifyUser(o.buyerId, { type: "status", title: `تحديث طلب الشراء: ${label}`, body: `«${o.title}»`, link: "/shop/mine#placed" });
  revalidatePath("/shop/mine");
}

/* ============================ complaints ============================= */

export async function submitComplaintAction(_prev: StoreState, fd: FormData): Promise<StoreState> {
  if (!(await realForm(fd))) return { error: "طلب غير صالح." };
  if (String(fd.get("website") ?? "")) return { ok: "شكراً، وصلتنا رسالتك." }; // honeypot: bots fill it
  const user = await member();
  const address = await ip();
  if (!rateLimit(`complaint-ip:${address}`, 4, 60 * 60_000) || (user && !rateLimit(`complaint:${user.id}`, 6, 24 * 60 * 60_000)))
    return { error: "بعت رسائل كتير — حاول بكرة." };
  const kind = fd.get("kind") === "suggestion" ? "suggestion" : "complaint";
  const subject = cleanText(fd.get("subject"), 120);
  const body = cleanText(fd.get("body"), 2000, true);
  const contact = user ? cleanText(user.email, 120) : cleanText(fd.get("contact"), 120);
  if (subject.length < 3) return { error: "اكتب عنوان مختصر." };
  if (body.length < 10) return { error: "اشرح بتفصيل أكتر (10 حروف على الأقل)." };
  if (!user && contact.length < 6) return { error: "اكتب إيميل أو موبايل نرد عليك عليه." };
  await db.insert(complaints).values({ userId: user?.id ?? null, kind, subject, body, contact });
  await notifyPlatformTeam({
    permission: "reports.manage",
    type: "system",
    title: kind === "complaint" ? "شكوى جديدة" : "اقتراح جديد",
    body: `${subject}${user ? ` — ${user.name}` : ""}`,
    link: "/dashboard/complaints",
  });
  return { ok: kind === "complaint" ? "وصلتنا شكوتك وهنراجعها في أقرب وقت." : "شكراً على اقتراحك!" };
}

export async function updateComplaintAction(fd: FormData) {
  if (!(await realForm(fd))) return;
  const { user, role } = await requirePermission("reports.manage");
  const cid = id(fd);
  const action = String(fd.get("action") ?? "");
  if (action === "delete") await db.delete(complaints).where(eq(complaints.id, cid));
  else if (["reviewed", "closed", "new"].includes(action)) await db.update(complaints).set({ status: action }).where(eq(complaints.id, cid));
  else return;
  await logAdminAction({ actorId: user.id, actorRole: role, action: `complaint.${action}`, targetType: "complaint", targetId: cid });
  revalidatePath("/dashboard/complaints");
}

/* =============================== jobs ================================ */

export async function createJobPostAction(_prev: StoreState, fd: FormData): Promise<StoreState> {
  if (!(await realForm(fd))) return { error: "طلب غير صالح." };
  const user = await member();
  if (!user) return { error: "سجّل دخولك الأول." };
  if (await platformAccount(user)) return { error: "حساب الإدارة بيراقب لوحة الوظائف ومش بينشر فيها." };
  if (!rateLimit(`job-new:${user.id}`, 5, 60 * 60_000)) return { error: "طلبات كتير — حاول بعد شوية." };
  const kind = fd.get("kind") === "hiring" ? "hiring" : "seeking";
  const title = cleanText(fd.get("title"), 100);
  const craft = cleanText(fd.get("craft"), 40);
  const city = cleanText(fd.get("city"), 40);
  const details = cleanText(fd.get("details"), 1500, true); // optional — empty = general request
  const phone = cleanPhone(fd.get("phone"));
  if (title.length < 3) return { error: "اكتب عنوان واضح." };
  if (!phone) return { error: "اكتب رقم موبايل صحيح للتواصل." };
  if (kind === "hiring") {
    const quota = await hiringQuota(user.id);
    if (!quota.isCraftsman) return { error: "طلب حرفي جديد متاح لحسابات الحرفيين بس." };
    if (quota.used >= quota.max)
      return { error: quota.max === 0 ? "باقتك الحالية مش بتسمح بطلبات حرفيين — رقّي باقتك." : `وصلت لحد باقتك (${quota.max.toLocaleString("ar-EG")} طلب مفتوح). احذف طلب قديم أو رقّي باقتك.` };
  } else {
    const [open] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(jobPosts)
      .where(and(eq(jobPosts.userId, user.id), eq(jobPosts.kind, "seeking"), eq(jobPosts.status, "open")));
    if ((open?.n ?? 0) >= 3) return { error: "عندك 3 إعلانات بحث عن عمل مفتوحة — احذف واحد الأول." };
  }
  await db.insert(jobPosts).values({ userId: user.id, kind, title, craft, city, details, phone });
  await notifyPlatformTeam({
    permission: "reports.manage",
    type: "activity",
    title: kind === "hiring" ? "طلب حرفي جديد" : "إعلان بحث عن عمل",
    body: `${user.name}: ${title}`,
    link: `/jobs?kind=${kind}`,
  });
  revalidateTag("store", { expire: 0 });
  revalidatePath("/jobs");
  return { ok: "تم النشر" };
}

export async function deleteJobPostAction(fd: FormData) {
  if (!(await realForm(fd))) return;
  const user = await member();
  if (!user) redirect("/login");
  const jid = id(fd);
  const [row] = await db.select({ userId: jobPosts.userId }).from(jobPosts).where(eq(jobPosts.id, jid)).limit(1);
  if (!row) return;
  const moderator = (await canAccess("reports.manage")).allowed;
  if (row.userId !== user.id && !moderator) return tamper(user.id, user.role, `/jobs#${jid}`, "delete someone else's job post");
  await db.delete(jobPosts).where(eq(jobPosts.id, jid));
  if (row.userId !== user.id) await logAdminAction({ actorId: user.id, actorRole: user.role, action: "job.delete", targetType: "job_post", targetId: jid });
  revalidateTag("store", { expire: 0 });
  revalidatePath("/jobs");
}

/* =============================== owner =============================== */

export async function saveStoreSettingsAction(fd: FormData) {
  if (!(await realForm(fd))) return;
  const { user, role } = await requirePermission("settings.manage");
  const value = clampStoreSettings({ commissionPercent: Number(fd.get("commissionPercent")), maxImages: Number(fd.get("maxImages")) });
  await db.insert(siteSettings).values({ key: "store", value }).onConflictDoUpdate({ target: siteSettings.key, set: { value } });
  await logAdminAction({ actorId: user.id, actorRole: role, action: "store.settings", meta: value });
  revalidatePath("/dashboard/store");
  revalidatePath("/shop");
}

/** Owner only: permanently delete a craftsman's account (profile, sessions, content cascade). */
export async function deleteCraftsmanAccountAction(fd: FormData) {
  if (!(await realForm(fd))) return;
  const { user, role } = await requirePermission("craftsmen.manage");
  if (role !== "owner") return tamper(user.id, role, "/dashboard/craftsmen#delete-account", "non-owner tried to delete an account");
  const cid = id(fd);
  const [c] = await db.select({ userId: craftsmen.userId, name: craftsmen.name }).from(craftsmen).where(eq(craftsmen.id, cid)).limit(1);
  if (!c) return;
  if (c.userId) {
    const [target] = await db.select({ role: users.role }).from(users).where(eq(users.id, c.userId)).limit(1);
    if (target?.role === "owner") return; // never delete an owner from the UI
  }
  await db.delete(craftsmen).where(eq(craftsmen.id, cid));
  if (c.userId) await db.delete(users).where(eq(users.id, c.userId));
  await logAdminAction({ actorId: user.id, actorRole: role, action: "craftsman.delete_account", targetType: "craftsman", targetId: cid, meta: { name: c.name } });
  revalidateTag("store", { expire: 0 });
  revalidatePath("/dashboard/craftsmen");
  revalidatePath("/craftsmen");
}

export async function createDiscountCodeAction(_prev: StoreState, fd: FormData): Promise<StoreState> {
  if (!(await realForm(fd))) return { error: "طلب غير صالح." };
  const { user, role } = await requirePermission("payments.manage");
  const code = normalizeCode(fd.get("code"));
  const percent = Math.round(Number(fd.get("percent")));
  const maxUses = Math.round(Number(fd.get("maxUses")));
  const expiresAt = new Date(String(fd.get("expiresAt") ?? ""));
  if (code.length < 4) return { error: "الكود لازم يكون 4 حروف/أرقام على الأقل (إنجليزي)." };
  if (!Number.isFinite(percent) || percent < 1 || percent > 100) return { error: "نسبة الخصم من 1 لـ 100%." };
  if (!Number.isFinite(maxUses) || maxUses < 1 || maxUses > 100_000) return { error: "عدد مرات الاستخدام من 1 لـ 100000." };
  if (Number.isNaN(expiresAt.getTime()) || expiresAt.getTime() <= Date.now()) return { error: "تاريخ الانتهاء لازم يكون في المستقبل." };
  if (expiresAt.getTime() > Date.now() + 2 * 365 * 86_400_000) return { error: "أقصى صلاحية سنتين." };
  try {
    await db.insert(discountCodes).values({ code, percent, maxUses, expiresAt, createdBy: user.id });
  } catch {
    return { error: "الكود ده موجود بالفعل." };
  }
  await logAdminAction({ actorId: user.id, actorRole: role, action: "discount.create", meta: { code, percent, maxUses } });
  revalidatePath("/dashboard/discounts");
  return { ok: `تم إنشاء الكود ${code}` };
}

/** Permanent delete (no soft state is kept). */
export async function deleteDiscountCodeAction(fd: FormData) {
  if (!(await realForm(fd))) return;
  const { user, role } = await requirePermission("payments.manage");
  const did = id(fd);
  await db.delete(discountCodes).where(eq(discountCodes.id, did));
  await logAdminAction({ actorId: user.id, actorRole: role, action: "discount.delete", targetType: "discount_code", targetId: did });
  revalidatePath("/dashboard/discounts");
}

/** Checkout preview (read-only, rate-limited so codes can't be brute-forced). */
export async function checkDiscountAction(code: string): Promise<{ percent?: number; error?: string }> {
  const user = await member();
  if (!user) return { error: "سجّل دخولك الأول." };
  if (!rateLimit(`discount-check:${user.id}`, 10, 10 * 60_000) || !rateLimit(`discount-check-ip:${await ip()}`, 20, 10 * 60_000))
    return { error: "محاولات كتير — حاول بعد شوية." };
  const found = await previewDiscount(code);
  return found ? { percent: found.percent } : { error: "الكود غير صحيح أو انتهت صلاحيته." };
}
