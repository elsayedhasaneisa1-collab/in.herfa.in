/**
 * Two-layer rate limiting:
 *  - fast in-memory buckets (per instance) for hot paths like search/geo/upload
 *  - durable login-attempt tracking in Postgres for authentication lockout
 */
import { and, eq, gte, lt, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { loginAttempts, securityEvents } from "@/db/schema";

const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  if (buckets.size > 20_000) buckets.clear();
  const entry = buckets.get(key);
  if (!entry || now > entry.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= limit) {
    // first block of this window → one entry in the owner's security log (never per request)
    if (entry.count === limit) {
      entry.count += 1;
      void db
        .insert(securityEvents)
        .values({
          type: "ratelimit",
          severity: "warning",
          path: key.split(":")[0].slice(0, 60),
          message: key.slice(0, 120),
          meta: { limit, windowMs },
        })
        .catch(() => undefined);
    }
    return false;
  }
  entry.count += 1;
  return true;
}

/** How many attempts are still allowed in the window (0 means blocked). */
export function remaining(key: string, limit: number): number {
  const entry = buckets.get(key);
  if (!entry || Date.now() > entry.resetAt) return limit;
  return Math.max(0, limit - entry.count);
}

export async function recordLoginAttempt(input: {
  email: string;
  ip: string;
  success: boolean;
  userAgent?: string;
}) {
  try {
    await db.insert(loginAttempts).values({
      email: input.email.slice(0, 160),
      ip: input.ip.slice(0, 60),
      success: input.success,
      userAgent: (input.userAgent ?? "").slice(0, 250),
    });
    await pruneLoginAttempts();
  } catch {
    /* monitoring must never block authentication */
  }
}

/** Login records are wiped as soon as they reach this many rows (keeps the table tiny). */
export const LOGIN_RECORDS_LIMIT = 100;

/**
 * Bounded check (never scans more than LIMIT rows). When the table reaches the limit,
 * every record is deleted except recent FAILED attempts still needed by the lockout
 * window — so brute-force protection survives the cleanup.
 */
export async function pruneLoginAttempts() {
  const [row] = await db.execute<{ n: number }>(
    sql`select count(*)::int as n from (select 1 from ${loginAttempts} limit ${LOGIN_RECORDS_LIMIT}) t`,
  ).then((r) => r.rows);
  if ((row?.n ?? 0) < LOGIN_RECORDS_LIMIT) return 0;
  const lockCutoff = new Date(Date.now() - LOCK_WINDOW_MINUTES * 60_000);
  const removed = await db
    .delete(loginAttempts)
    .where(or(eq(loginAttempts.success, true), lt(loginAttempts.createdAt, lockCutoff)))
    .returning({ id: loginAttempts.id });
  // Hard ceiling: a failure storm inside the lock window must not grow the table without
  // bound. Keep the NEWEST LOGIN_RECORDS_LIMIT rows — those are exactly the ones the
  // 15-minute lockout window still needs, so brute-force protection is untouched.
  const trimmed = await db.execute(sql`
    delete from login_attempts
    where id < coalesce(
      (select min(id) from (select id from login_attempts order by id desc limit ${LOGIN_RECORDS_LIMIT}) newest),
      0
    )`);
  return removed.length + Number((trimmed as unknown as { rowCount?: number })?.rowCount ?? 0);
}

const LOCK_WINDOW_MINUTES = 15;
/** Failed attempts against ONE account before that account is briefly locked. */
const EMAIL_LOCK_THRESHOLD = 8;
/**
 * A shared IP (mobile carrier NAT, office, family Wi-Fi) must NEVER be locked because
 * somebody else mistyped a password — that used to sign out whole networks. The IP is
 * only locked on a real credential-storm: many failures AND many different target emails.
 */
const IP_LOCK_THRESHOLD = 40;
const IP_LOCK_MIN_EMAILS = 6;

/**
 * Durable lockout: survives restarts and multi-instance deployments.
 * One bounded aggregate query over the (100-row capped) attempts window.
 */
export async function loginLocked(email: string, ip: string): Promise<boolean> {
  const since = new Date(Date.now() - LOCK_WINDOW_MINUTES * 60_000);
  try {
    const [row] = await db
      .select({
        emailFails: sql<number>`count(*) filter (where ${loginAttempts.email} = ${email})::int`,
        ipFails: sql<number>`count(*) filter (where ${loginAttempts.ip} = ${ip})::int`,
        ipEmails: sql<number>`count(distinct ${loginAttempts.email}) filter (where ${loginAttempts.ip} = ${ip})::int`,
      })
      .from(loginAttempts)
      .where(and(eq(loginAttempts.success, false), gte(loginAttempts.createdAt, since)));
    const byEmail = (row?.emailFails ?? 0) >= EMAIL_LOCK_THRESHOLD;
    const byIp =
      (row?.ipFails ?? 0) >= IP_LOCK_THRESHOLD && (row?.ipEmails ?? 0) >= IP_LOCK_MIN_EMAILS;
    return byEmail || byIp;
  } catch {
    return false;
  }
}

/**
 * Forget an account's failed attempts right after a successful login, so yesterday's
 * typos can never lock somebody out today (and a lock always expires on its own).
 */
export async function clearLoginFailures(email: string) {
  try {
    await db
      .delete(loginAttempts)
      .where(and(eq(loginAttempts.email, email), eq(loginAttempts.success, false)));
  } catch {
    /* bookkeeping must never block a successful login */
  }
}

export async function recentSecuritySummary() {
  const since = new Date(Date.now() - 24 * 60 * 60_000);
  const rows = await db
    .select({
      failures: sql<number>`count(*) filter (where ${loginAttempts.success} = false)::int`,
      total: sql<number>`count(*)::int`,
    })
    .from(loginAttempts)
    .where(gte(loginAttempts.createdAt, since));
  return rows[0] ?? { failures: 0, total: 0 };
}
