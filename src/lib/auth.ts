import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { compareSync } from "bcryptjs";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { and, desc, eq, gt, isNull, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { passwordResets, sessions, users } from "@/db/schema";
import { clientIpFromHeaders } from "@/lib/security";

export const SESSION_COOKIE = "hirfa_session";
const SESSION_TTL_DAYS = 30;
const SESSION_IDLE_DAYS = 14;
const SESSION_TOUCH_MS = 60 * 60_000;
const RESET_TTL_MINUTES = 30;

/* ------------------------------- passwords ------------------------------ */

/** scrypt with a per-password salt (64-byte key, stored as `salt:hash`). */
export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string) {
  // SQL-created owners use pgcrypto bcrypt, upgraded to native scrypt at first login.
  if (/^\$2[aby]\$(?:10|11|12)\$[./A-Za-z0-9]{53}$/.test(stored)) {
    return Buffer.byteLength(password,"utf8") <= 72 && compareSync(password,stored);
  }
  if (!/^[0-9a-f]{32}:[0-9a-f]{128}$/i.test(stored)) return false;
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const known = Buffer.from(hash, "hex");
  const test = scryptSync(password, salt, 64);
  if (known.length !== test.length) return false;
  return timingSafeEqual(test, known);
}

/** Password policy shared by every account-creating flow. */
export function passwordProblem(password: string): string | null {
  if (password.length < 8) return "كلمة السر لازم 8 حروف على الأقل.";
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return "كلمة السر لازم تحتوي حروف وأرقام.";
  }
  if (/^(12345678|password|hirfa1234)$/i.test(password)) return "كلمة السر ضعيفة، اختار كلمة أقوى.";
  return null;
}

/* -------------------------------- sessions ------------------------------ */

async function requestFingerprint() {
  try {
    const h = await headers();
    return {
      ip: clientIpFromHeaders(h),
      userAgent: (h.get("user-agent") ?? "").slice(0, 250),
    };
  } catch {
    return { ip: "", userAgent: "" };
  }
}

export async function createSession(userId: number) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 86_400_000);
  const { ip, userAgent } = await requestFingerprint();
  // One active session per account: signing in on a new device signs every other
  // device out and deletes their session rows (their push devices cascade away too).
  await db.transaction(async (tx) => {
    await tx.delete(sessions).where(eq(sessions.userId, userId));
    await tx.insert(sessions).values({ id: token, userId, expiresAt, ip, userAgent });
  });
  forgetUserSessions(userId);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_DAYS * 86_400,
    secure: process.env.HTTPS_ONLY === "1" || process.env.NODE_ENV === "production",
  });
  return token;
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    forgetSession(token);
    await db.update(sessions).set({ revokedAt: new Date() }).where(eq(sessions.id, token));
    await db.delete(sessions).where(eq(sessions.id, token));
  }
  jar.delete(SESSION_COOKIE);
}

/** Sign out everywhere (optionally keeping the current device signed in). */
export async function revokeAllSessions(userId: number, keepCurrent = false) {
  forgetUserSessions(userId);
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value ?? "";
  const where = keepCurrent && token
    ? and(eq(sessions.userId, userId), ne(sessions.id, token))
    : eq(sessions.userId, userId);
  await db.update(sessions).set({ revokedAt: new Date() }).where(where);
  await db.delete(sessions).where(where);
}

export async function listSessions(userId: number) {
  return db
    .select()
    .from(sessions)
    .where(and(eq(sessions.userId, userId), gt(sessions.expiresAt, new Date()), isNull(sessions.revokedAt)))
    .orderBy(desc(sessions.lastSeenAt))
    .limit(20);
}

export async function currentSessionToken() {
  const jar = await cookies();
  return jar.get(SESSION_COOKIE)?.value ?? "";
}

/* Session micro-cache: one DB lookup per token per 15s (and stale-on-error up to 5 min). */
type CachedUser = { user: typeof users.$inferSelect; at: number };
const SESSION_TTL_MS = 15_000;
const SESSION_STALE_MS = 30 * 60_000; // serve a verified user through DB blips up to 30 min
const sessionCache = new Map<string, CachedUser>();
function rememberSession(token: string, user: typeof users.$inferSelect) {
  if (sessionCache.size > 5_000) sessionCache.clear();
  sessionCache.set(token, { user, at: Date.now() });
}
export function forgetSession(token?: string) {
  if (token) sessionCache.delete(token);
}
export function forgetUserSessions(userId: number) {
  for (const [token, entry] of sessionCache) if (entry.user.id === userId) sessionCache.delete(token);
}

export const getCurrentUser = cache(async () => {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const idleCutoff = new Date(Date.now() - SESSION_IDLE_DAYS * 86_400_000);
  const hit = sessionCache.get(token);
  if (hit && Date.now() - hit.at < SESSION_TTL_MS) return hit.user;
  try {
  const rows = await db
    .select({ user: users, lastSeenAt: sessions.lastSeenAt })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(
      and(
        eq(sessions.id, token),
        gt(sessions.expiresAt, new Date()),
        isNull(sessions.revokedAt),
        eq(users.status, "active"),
      ),
    )
    .limit(1);
  const row = rows[0];
  if (!row) {
    forgetSession(token);
    return null;
  }
  if (row.lastSeenAt < idleCutoff) {
    await db.delete(sessions).where(eq(sessions.id, token));
    forgetSession(token);
    return null;
  }
  // Sliding idle window: refresh "last seen" at most once an hour (one tiny write per user/hour).
  // Before this, lastSeenAt was never updated, so active users were logged out 14 days after login.
  if (Date.now() - new Date(row.lastSeenAt).getTime() > SESSION_TOUCH_MS) {
    db.update(sessions)
      .set({ lastSeenAt: new Date() })
      .where(eq(sessions.id, token))
      .catch(() => undefined);
  }
  rememberSession(token, row.user);
  return row.user;
  } catch (error) {
    console.error("[auth] session lookup failed:", (error as Error)?.message ?? error);
    // A DB hiccup is NOT a logout: keep a recently verified user signed in, retry once,
    // and flag the request so layouts show "retry" instead of bouncing to /login.
    if (hit && Date.now() - hit.at < SESSION_STALE_MS) return hit.user;
    const retried = await retrySessionLookup(token);
    if (retried) return retried;
    lookupState().failed = true;
    return null;
  }
});

/** Per-request flag: true when the session could not be checked because the DB was unreachable. */
const lookupState = cache(() => ({ failed: false }));
export function sessionLookupFailed() {
  return lookupState().failed;
}

async function retrySessionLookup(token: string) {
  await new Promise((r) => setTimeout(r, 350));
  try {
    const [row] = await db
      .select({ user: users })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(and(eq(sessions.id, token), gt(sessions.expiresAt, new Date()), isNull(sessions.revokedAt), eq(users.status, "active")))
      .limit(1);
    if (row) rememberSession(token, row.user);
    return row?.user ?? null;
  } catch {
    return null;
  }
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    const { redirect } = await import("next/navigation");
    redirect("/login");
  }
  return user!;
}

/**
 * Sensitive operations (changing email/password, approving money, deleting an
 * account) require the user to re-confirm their password — proving account
 * ownership even with a stolen session cookie.
 */
export async function confirmPassword(password: string): Promise<boolean> {
  const user = await getCurrentUser();
  if (!user || !password) return false;
  return verifyPassword(password, user.passwordHash);
}

/* ----------------------------- password reset --------------------------- */

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

export async function createPasswordReset(userId: number) {
  const token = randomBytes(32).toString("hex");
  await db.insert(passwordResets).values({
    userId,
    tokenHash: sha256(token),
    expiresAt: new Date(Date.now() + RESET_TTL_MINUTES * 60_000),
  });
  return token;
}

export async function consumePasswordReset(token: string) {
  if (!token || token.length < 32) return null;
  const rows = await db
    .select()
    .from(passwordResets)
    .where(and(eq(passwordResets.tokenHash, sha256(token)), isNull(passwordResets.usedAt)))
    .limit(1);
  const row = rows[0];
  if (!row || row.expiresAt < new Date()) return null;
  await db.update(passwordResets).set({ usedAt: new Date() }).where(eq(passwordResets.id, row.id));
  await db.delete(passwordResets).where(eq(passwordResets.userId, row.userId));
  return row.userId;
}

/* --------------------------------- helpers ------------------------------ */

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 160;
}

export function isValidEgyptPhone(phone: string) {
  return /^01[0125][0-9]{8}$/.test(phone.replace(/[^\d]/g, ""));
}

export async function sessionCount(userId: number) {
  const rows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(sessions)
    .where(and(eq(sessions.userId, userId), gt(sessions.expiresAt, new Date()), isNull(sessions.revokedAt)));
  return rows[0]?.count ?? 0;
}
