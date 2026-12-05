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
  getCurrentUser,
  hashPassword,
  isValidEmail,
  normalizeEmail,
  passwordProblem,
  revokeAllSessions,
  verifyPassword,
} from "@/lib/auth";
import { loginLocked, rateLimit, recordLoginAttempt } from "@/lib/rate-limit";
import { clientIpFromHeaders } from "@/lib/security";
import { logSecurityEvent } from "@/lib/audit";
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
  if (!isValidEmail(email)) return { error: "الإيميل أو كلمة السر غير صحيحة." };
  const h = await headers();
  const ip = clientIpFromHeaders(h);
  const userAgent = (h.get("user-agent") ?? "").slice(0, 250);

  // Layer 1: burst protection. Layer 2: durable account/IP lockout.
  if (!rateLimit(`login:${ip}:${email}`, 8, 300_000) || (await loginLocked(email, ip))) {
    await recordLoginAttempt({ email, ip, success: false, userAgent });
    await logSecurityEvent({
      type: "auth.locked",
      severity: "warning",
      path: "/login",
      message: "login blocked after repeated failures",
      meta: { email },
      ip,
    });
    return { error: "محاولات دخول كتير — استنى شوية وحاول تاني." };
  }

  const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
  const user = rows[0];
  const valid = Boolean(user && verifyPassword(password, user.passwordHash));

  await recordLoginAttempt({ email, ip, success: valid, userAgent });

  if (!user || !valid) {
    await logSecurityEvent({
      type: "auth.failed",
      severity: "warning",
      userId: user?.id ?? null,
      path: "/login",
      message: "invalid credentials",
      meta: { email },
      ip,
    });
    return { error: "الإيميل أو كلمة السر غير صحيحة." };
  }
  if (user.status === "banned") {
    await logSecurityEvent({
      type: "auth.failed",
      severity: "warning",
      userId: user.id,
      path: "/login",
      message: "banned account login attempt",
      ip,
    });
    return { error: "الحساب موقوف. تواصل مع الدعم." };
  }

  await createSession(user.id);
  await logSecurityEvent({
    type: "auth.success",
    userId: user.id,
    path: "/login",
    message: "login success",
    ip,
  });
  if (user.role === "customer") redirect("/account");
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
  const weak = passwordProblem(password);
  if (weak) return { error: weak };

  const ip = clientIpFromHeaders(await headers());
  if (!rateLimit(`signup:${ip}`, 4, 60 * 60_000)) {
    return { error: "تم إنشاء حسابات كتير من نفس الجهاز. حاول بعد شوية." };
  }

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
  const weak = passwordProblem(password);
  if (weak) return { error: weak };
  if (!craft) return { error: "اختار التخصص." };
  const ip = clientIpFromHeaders(await headers());
  if (!rateLimit(`signup:${ip}`, 4, 60 * 60_000)) {
    return { error: "تم إنشاء حسابات كتير من نفس الجهاز. حاول بعد شوية." };
  }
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


export async function logoutEverywhereFromAccountAction() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  await revokeAllSessions(user.id, false);
  await logSecurityEvent({
    type: "auth.success",
    userId: user.id,
    path: "/account",
    message: "logout from all devices",
  });
  const jar = await import("next/headers").then((m) => m.cookies());
  (await jar).delete("hirfa_session");
  redirect("/login");
}
