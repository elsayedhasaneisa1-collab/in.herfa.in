"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import {
  cardDesigns,
  craftsmen,
  DEFAULT_AVAILABILITY,
  plans,
  serviceRequests,
  subscriptions,
  users,
} from "@/db/schema";
import {
  createSession,
  destroySession,
  hashPassword,
  isValidEmail,
  normalizeEmail,
  verifyPassword,
} from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { clientIpFromHeaders } from "@/lib/security";
import { headers } from "next/headers";
import {
  CARD_FONTS,
  CARD_PALETTES,
  CARD_PATTERNS,
  CARD_TEMPLATES,
  cityCoords,
  CRAFTS,
} from "@/lib/design";
import { slugify } from "@/lib/utils";

export type AuthState = { error?: string; success?: string };

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const password = String(formData.get("password") ?? "");

  if (!email || !password) return { error: "اكتب الإيميل وكلمة السر." };
  if (!isValidEmail(email)) return { error: "الإيميل شكله غلط." };
  const ip = clientIpFromHeaders(await headers());
  if (!rateLimit(`login:${ip}:${email}`, 8, 300_000)) {
    return { error: "محاولات دخول كتير — استنى 5 دقائق وحاول تاني." };
  }

  const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
  const user = rows[0];
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return { error: "الإيميل أو كلمة السر غير صحيحة." };
  }
  if (user.status === "banned") {
    return { error: "تم حظر هذا الحساب لمخالفة شروط الاستخدام." };
  }

  await createSession(user.id);
  if (user.role === "customer") {
    redirect("/account");
  }
  redirect("/dashboard");
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}

export async function customerRegisterAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const get = (key: string) => String(formData.get(key) ?? "").trim();

  const name = get("name");
  const email = normalizeEmail(get("email"));
  const phone = get("phone");
  const city = get("city");
  const area = get("area");
  const password = get("password");

  if (!name || !email || !phone || !password) {
    return { error: "كمّل البيانات الأساسية المطلوبة." };
  }
  if (!isValidEmail(email)) return { error: "الإيميل شكله غلط." };
  if (password.length < 6) return { error: "كلمة السر لازم 6 حروف على الأقل." };

  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing.length) return { error: "الإيميل ده مسجّل قبل كده. جرّب تسجّل دخول." };

  const [created] = await db
    .insert(users)
    .values({
      name,
      email,
      phone,
      city,
      area,
      passwordHash: hashPassword(password),
      role: "customer",
      status: "active",
    })
    .returning();

  // Link any earlier guest requests with the same phone number
  await db
    .update(serviceRequests)
    .set({ customerUserId: created.id })
    .where(eq(serviceRequests.customerPhone, phone));

  await createSession(created.id);
  redirect("/account?welcome=1");
}

export async function joinAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const get = (key: string) => String(formData.get(key) ?? "").trim();

  const name = get("name");
  const email = normalizeEmail(get("email"));
  const phone = get("phone");
  const password = get("password");
  const craft = get("craft");
  const city = get("city");
  const area = get("area");
  const years = Number(get("yearsExperience") || 1);
  const bio = get("bio");
  const description = get("description");
  const priceFrom = Number(get("priceFrom") || 0);
  const planSlug = get("plan");
  const accountType = get("accountType") === "company" ? "company" : "individual";

  if (!name || !email || !phone || !password) return { error: "كمّل كل البيانات الأساسية." };
  if (!isValidEmail(email)) return { error: "الإيميل شكله غلط." };
  if (password.length < 6) return { error: "كلمة السر لازم 6 حروف على الأقل." };
  if (!craft) return { error: "اختار التخصص." };
  if (!city) return { error: "اختار المحافظة." };

  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing.length) return { error: "الإيميل ده مسجّل قبل كده. جرّب تسجّل دخول." };

  const planRows = await db
    .select()
    .from(plans)
    .where(eq(plans.slug, planSlug || "starter"))
    .limit(1);
  const plan = planRows[0];

  const [user] = await db
    .insert(users)
    .values({
      name,
      email,
      phone,
      city,
      area,
      passwordHash: hashPassword(password),
      role: "craftsman",
      status: "active",
    })
    .returning();

  const baseSlug = slugify(name) || "harfa";
  const slug = `${baseSlug}-${Math.random().toString(36).slice(2, 5)}`;
  const coords = cityCoords(city);

  const [craftsman] = await db
    .insert(craftsmen)
    .values({
      userId: user.id,
      slug,
      name,
      craft,
      city,
      area,
      lat: coords.lat,
      lng: coords.lng,
      phone,
      whatsapp: phone,
      bio,
      description,
      yearsExperience: Number.isFinite(years) ? years : 1,
      priceFrom: Number.isFinite(priceFrom) ? priceFrom : 0,
      accountType: plan?.category === "company" ? "company" : accountType,
      locationConsent: get("locationConsent") === "on",
      showOnMap: get("locationConsent") === "on",
      serviceRadiusKm: 25,
      serviceCities: city ? [city] : [],
      availability: DEFAULT_AVAILABILITY,
      planId: plan?.id ?? null,
      status: "active",
      avatarUrl: `/images/avatars/craftsman-${Math.floor(Math.random() * 10) + 1}.jpg`,
      coverUrl: CRAFTS.find((c) => c.key === craft)?.photo ?? "/images/crafts/craft-1.jpg",
      ratingTenths: 0,
      reviewsCount: 0,
      jobsDone: 0,
      responseMinutes: 60,
      featuredOrder: plan?.searchBoost ?? 0,
    })
    .returning();

  if (plan) {
    await db.insert(subscriptions).values({
      craftsmanId: craftsman.id,
      planId: plan.id,
      status: "active",
      endsAt: new Date(Date.now() + 30 * 86_400_000),
      autoRenew: true,
    });
  }

  const palette = CARD_PALETTES.find((p) => p.key === get("palette")) ?? CARD_PALETTES[0];
  const template = CARD_TEMPLATES.some((t) => t.key === get("template"))
    ? get("template")
    : CARD_TEMPLATES[0].key;
  const font = CARD_FONTS.some((f) => f.key === get("font")) ? get("font") : CARD_FONTS[0].key;
  const pattern = CARD_PATTERNS.some((p) => p.key === get("pattern"))
    ? get("pattern")
    : CARD_PATTERNS[0].key;

  await db.insert(cardDesigns).values({
    craftsmanId: craftsman.id,
    template,
    bgStart: palette.bgStart,
    bgEnd: palette.bgEnd,
    accent: palette.accent,
    textColor: palette.text,
    font,
    pattern,
    icon: CRAFTS.find((c) => c.key === craft)?.icon ?? "tools",
    tagline: bio.slice(0, 90),
  });

  await createSession(user.id);
  redirect("/dashboard?welcome=1");
}
