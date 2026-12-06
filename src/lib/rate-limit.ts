/**
 * Two-layer rate limiting:
 *  - fast in-memory buckets (per instance) for hot paths like search/geo/upload
 *  - durable login-attempt tracking in Postgres for authentication lockout
 */
import { and, eq, gte, lt, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { loginAttempts } from "@/db/schema";

const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  if (buckets.size > 20_000) buckets.clear();
  const entry = buckets.get(key);
  if (!entry || now > entry.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= limit) return false;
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
  return removed.length;
}

const LOCK_WINDOW_MINUTES = 15;
const LOCK_THRESHOLD = 8;

/** Durable lockout: survives restarts and multi-instance deployments. */
export async function loginLocked(email: string, ip: string): Promise<boolean> {
  const since = new Date(Date.now() - LOCK_WINDOW_MINUTES * 60_000);
  try {
    const rows = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(loginAttempts)
      .where(
        and(
          eq(loginAttempts.success, false),
          gte(loginAttempts.createdAt, since),
          sql`(${loginAttempts.email} = ${email} OR ${loginAttempts.ip} = ${ip})`,
        ),
      );
    return (rows[0]?.count ?? 0) >= LOCK_THRESHOLD;
  } catch {
    return false;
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
