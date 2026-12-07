"use server";

import { randomUUID, createHash } from "node:crypto";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import {
  cardDesigns,
  craftsmen,
  DEFAULT_AVAILABILITY,
  plans,
  serviceRequests,
  staff,
  subscriptions,
  teamInvites,
  users,
} from "@/db/schema";
import {
  DELEGABLE_WORKSPACE_KEYS,
  sanitizeGrantedPermissions,
} from "@/lib/permissions";
import { notifyPlatformTeam } from "@/lib/notify";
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
import { clearLoginFailures, loginLocked, rateLimit, recordLoginAttempt } from "@/lib/rate-limit";
import { clientIpFromHeaders, sanitizeText } from "@/lib/security";
import { logSecurityEvent } from "@/lib/audit";
import { headers } from "next/headers";
import {
  CARD_FONTS,
  CARD_PALETTES,
  CARD_PATTERNS,
  CARD_TEMPLATES,
  cityCoords,
  CRAFTS,
  isKnownGovernorate,
} from "@/lib/design";
import { slugify } from "@/lib/utils";

export type AuthState = { error?: string; success?: string };

/** A valid scrypt hash of a random throwaway secret (no account uses it). */
const TIMING_DUMMY_HASH = hashPassword(randomUUID());

export async function loginAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const password = String(formData.get("password") ?? "");

  if (!email || !password) return { error: "اكتب الإيميل وكلمة السر." };
  if (!isValidEmail(email)) return { error: "الإيميل أو كلمة السر غير صحيحة." };
  const h = await headers();
  const ip = clientIpFromHeaders(h);
  const userAgent = (h.get("user-agent") ?? "").slice(0, 250);

  // Layer 1: burst protection. Layer 2: durable account/IP lockout.
  if (
    !rateLimit(`login:${ip}:${email}`, 8, 300_000) ||
    (await loginLocked(email, ip))
  ) {
    // No attempt row here: recording another failure would keep sliding the lock
    // window and lock a legitimate user out forever while they retry.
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

  const rows = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  const user = rows[0];
  // run the same scrypt work for unknown emails, so response time can't reveal who has an account
  const valid = user ? verifyPassword(password, user.passwordHash) : (verifyPassword(password, TIMING_DUMMY_HASH), false);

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
  if (
    user.status !== "active" ||
    (["owner", "admin", "moderator", "staff"].includes(user.role) &&
      password === "hirfa1234")
  ) {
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

  if (user.passwordHash.startsWith("$2")) {
    await db
      .update(users)
      .set({ passwordHash: hashPassword(password) })
      .where(
        and(eq(users.id, user.id), eq(users.passwordHash, user.passwordHash)),
      );
  }
  await clearLoginFailures(email);
  await createSession(user.id);
  await logSecurityEvent({
    type: "auth.success",
    userId: user.id,
    path: "/login",
    message: "login success",
    ip,
  });
  const next = String(formData.get("next") ?? "");
  // strict same-site whitelist (never an open redirect); /requests is where the sign-in card sends people
  if (/^\/craftsmen\/[a-zA-Z0-9_\-%\u0600-\u06ff]+(?:#reviews)?$/.test(next) || next === "/requests")
    redirect(next);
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
  // Separate budget from the craftsman join flow, and generous enough for a shared
  // mobile/NAT IP (a whole family or office registering must not be blocked).
  if (!rateLimit(`signup:customer:${ip}`, 12, 60 * 60_000)) {
    return { error: "تم إنشاء حسابات كتير من نفس الجهاز. حاول بعد شوية." };
  }

  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  if (existing.length)
    return { error: "الإيميل ده مسجّل قبل كده. جرّب تسجّل دخول." };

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

  // Guest requests remain private to their tracking code; an unverified phone is not proof of ownership.

  // The platform owner / team sees every new client.
  await notifyPlatformTeam({
    permission: "users.manage",
    type: "account",
    title: "عميل جديد انضم لحِرفتي",
    body: `${name}${city ? ` — ${city}` : ""}`,
    link: "/dashboard/users",
  });

  await createSession(created.id);
  redirect("/account?welcome=1");
}

export async function joinAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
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
  /** optional detailed description of the place (وصف تفصيلي للمكان) */
  const placeDetails = sanitizeText(get("placeDetails"), 300);
  const priceFrom = Number(get("priceFrom") || 0);
  const planSlug = get("plan");
  const accountType =
    get("accountType") === "company" ? "company" : "individual";

  if (!name || !email || !phone || !password)
    return { error: "كمّل كل البيانات الأساسية." };
  if (!isValidEmail(email)) return { error: "الإيميل شكله غلط." };
  const weak = passwordProblem(password);
  if (weak) return { error: weak };
  if (!CRAFTS.some((c) => c.key === craft))
    return { error: "اختار تخصص متاح من الدليل." };
  const ip = clientIpFromHeaders(await headers());
  if (!rateLimit(`signup:craftsman:${ip}`, 12, 60 * 60_000)) {
    return { error: "تم إنشاء حسابات كتير من نفس الجهاز. حاول بعد شوية." };
  }
  if (!city) return { error: "اختار المحافظة." };
  if (!isKnownGovernorate(city)) return { error: "اختار محافظة صحيحة من القائمة." };

  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  if (existing.length)
    return { error: "الإيميل ده مسجّل قبل كده. جرّب تسجّل دخول." };

  const planRows = await db
    .select()
    .from(plans)
    .where(eq(plans.slug, "starter"))
    .limit(1);
  const plan = planRows[0];

  const user = await db.transaction(async (tx) => {
    const [user] = await tx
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
    const slug = `${baseSlug}-${randomUUID().slice(0, 8)}`;
    const coords = cityCoords(city);

    const [craftsman] = await tx
      .insert(craftsmen)
      .values({
        userId: user.id,
        slug,
        name,
        craft,
        city,
        area,
        placeDetails,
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
        // Account-activation gate (NOT identity verification): the profile
        // stays hidden and the dashboard locked until the platform team
        // reviews and activates the account.
        status: "pending",
        avatarUrl: "",
        coverUrl:
          CRAFTS.find((c) => c.key === craft)?.photo ??
          "/images/crafts/craft-1.jpg",
        ratingTenths: 0,
        reviewsCount: 0,
        jobsDone: 0,
        responseMinutes: 60,
        featuredOrder: plan?.searchBoost ?? 0,
      })
      .returning();

    if (plan) {
      await tx.insert(subscriptions).values({
        craftsmanId: craftsman.id,
        planId: plan.id,
        status: "active",
        endsAt: new Date(Date.now() + 30 * 86_400_000),
        autoRenew: true,
      });
    }

    const palette =
      CARD_PALETTES.find((p) => p.key === get("palette")) ?? CARD_PALETTES[0];
    const template = CARD_TEMPLATES.some((t) => t.key === get("template"))
      ? get("template")
      : CARD_TEMPLATES[0].key;
    const font = CARD_FONTS.some((f) => f.key === get("font"))
      ? get("font")
      : CARD_FONTS[0].key;
    const pattern = CARD_PATTERNS.some((p) => p.key === get("pattern"))
      ? get("pattern")
      : CARD_PATTERNS[0].key;

    await tx.insert(cardDesigns).values({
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

    // Alert the owner + everyone who can manage craftsmen: a new account
    // is waiting for review & activation.
    await notifyPlatformTeam(
      {
        permission: "accounts.activate",
        type: "account",
        title: "طلب حساب حرفي جديد بانتظار المراجعة",
        body: `${name} — ${craft} • ${city}${area ? ` • ${area}` : ""}`,
        link: "/dashboard/activations",
      },
      tx,
    );

    return user;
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

/* ------------------------------------------------------------------ */
/* Team invite codes: the owner generates a code carrying a role +     */
/* permissions; a team member redeems it to create their account.      */
/* ------------------------------------------------------------------ */

export async function redeemTeamInviteAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const get = (key: string) => String(formData.get(key) ?? "").trim();

  const code = get("code").toUpperCase().replace(/\s+/g, "");
  const name = get("name");
  const email = normalizeEmail(get("email"));
  const phone = get("phone");
  const password = get("password");

  if (!code) return { error: "اكتب كود الدعوة." };
  if (!name || !email || !password) return { error: "كمّل البيانات الأساسية." };
  if (!isValidEmail(email)) return { error: "الإيميل شكله غلط." };
  const weak = passwordProblem(password);
  if (weak) return { error: weak };

  const ip = clientIpFromHeaders(await headers());
  if (!rateLimit(`invite:${ip}`, 6, 60 * 60_000)) {
    return { error: "محاولات كتير. حاول بعد شوية." };
  }

  const result = await db.transaction(async (tx) => {
    const digest = createHash("sha256").update(code).digest("hex");
    const [invite] = await tx
      .select()
      .from(teamInvites)
      .where(eq(teamInvites.code, digest))
      .limit(1)
      .for("update");
    if (
      !invite ||
      invite.status !== "active" ||
      !invite.expiresAt ||
      invite.expiresAt.getTime() <= Date.now()
    )
      return {
        error: "كود الدعوة غير صالح أو تم استخدامه أو انتهت صلاحيته.",
      } as const;
    const [owner] = await tx
      .select({ id: users.id, role: users.role })
      .from(users)
      .where(
        and(
          eq(users.id, invite.createdById),
          inArray(users.role, ["owner", "craftsman"]),
          eq(users.status, "active"),
        ),
      )
      .limit(1);
    if (!owner) return { error: "الدعوة لم تعد متاحة." } as const;
    const workspace = owner.role === "craftsman";
    if (workspace) {
      const [profile] = await tx
        .select({ status: craftsmen.status })
        .from(craftsmen)
        .where(eq(craftsmen.userId, owner.id))
        .limit(1);
      if (profile?.status !== "active")
        return { error: "الورشة غير مفعلة حالياً." } as const;
    }
    const [created] = await tx
      .insert(users)
      .values({
        name: name.slice(0, 80),
        email,
        phone,
        passwordHash: hashPassword(password),
        role: workspace ? "staff" : "moderator",
        status: "active",
      })
      .onConflictDoNothing({ target: users.email })
      .returning({ id: users.id });
    if (!created)
      return {
        error: "هذا البريد مسجل بالفعل. استخدم بريدًا آخر للدعوة.",
      } as const;
    await tx.insert(staff).values({
      ownerId: owner.id,
      userId: created.id,
      name,
      email,
      phone,
      role: workspace ? "editor" : "moderator",
      permissions: sanitizeGrantedPermissions(
        "moderator",
        invite.permissions,
      ).filter((k) => !workspace || DELEGABLE_WORKSPACE_KEYS.includes(k)),
      status: "active",
    });
    await tx
      .update(teamInvites)
      .set({ status: "used", usedById: created.id, usedAt: new Date() })
      .where(eq(teamInvites.id, invite.id));
    await notifyPlatformTeam(
      {
        type: "account",
        title: workspace
          ? "عضو جديد في فريق ورشة"
          : "انضم عضو جديد لفريق المنصة",
        body: `${name} — ${invite.label}`,
        link: "/dashboard/team",
      },
      tx,
    );
    return { id: created.id } as const;
  });
  if (!result.id) return { error: result.error };
  await createSession(result.id);
  redirect("/dashboard?welcome=team");
}
