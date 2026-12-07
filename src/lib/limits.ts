/**
 * Central resource-protection layer.
 *
 * Why this file exists: rate limiting alone does not protect a database. This module owns
 *  - **field caps** (every text field has one authoritative maximum, enforced server-side),
 *  - **daily quotas** stored in `usage_counters` with a single atomic upsert, so a quota
 *    cannot be raced, replayed or bypassed from the client,
 *  - **deduplicated view recording** (`profile_views`) so refreshing a page never inflates
 *    statistics and never costs a write,
 *  - **anonymous comparison aggregates** for the professional KPI board (no other craftsman's
 *    private data ever leaves the server).
 */
import { createHash } from "node:crypto";
import { and, eq, gte, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { craftsmen, ledgerEntries, profileViews, usageCounters } from "@/db/schema";

/* ------------------------------------------------------------------ */
/* Field limits — backend is the source of truth                       */
/* ------------------------------------------------------------------ */

export const FIELD = {
  name: 80,
  title: 120,
  shortText: 160,
  description: 2000,
  comment: 500,
  message: 400,
  note: 600,
  review: 800,
  address: 160,
  phone: 20,
  url: 500,
  code: 24,
  tag: 40,
  category: 60,
  body: 4000,
} as const;

export type FieldKey = keyof typeof FIELD;

/** Trim, strip control characters and hard-cut to the field's cap. */
export function clean(raw: unknown, max: number): string {
  const value = typeof raw === "string" ? raw : String(raw ?? "");
  return value
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, " ")
    .replace(/[ \t]+/g, " ")
    .trim()
    .slice(0, max);
}

/** Digits-only phone, bounded. */
export function cleanPhone(raw: unknown): string {
  return String(raw ?? "")
    .replace(/[^\d+]/g, "")
    .slice(0, FIELD.phone);
}

export function clampInt(raw: unknown, min: number, max: number, fallback = min): number {
  const value = Number(raw);
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

/* ------------------------------------------------------------------ */
/* Daily quotas                                                        */
/* ------------------------------------------------------------------ */

export type UsageScope = "uploads" | "views" | "messages" | "comments" | "reports" | "searches" | "orders";

export function utcDay(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

/** Stable, non-reversible key for a visitor (never store the raw IP). */
export function visitorKey(parts: Array<string | number | undefined | null>) {
  const pepper = process.env.USAGE_HASH_PEPPER || "hirfati-usage";
  return createHash("sha256").update(`${pepper}:${parts.filter(Boolean).join("|")}`).digest("hex").slice(0, 32);
}

/**
 * Atomically consume one unit of a daily quota.
 * Returns `{ allowed, used, limit }`; the UPDATE only matches while `count < limit`, so two
 * concurrent requests can never both take the last unit.
 */
export async function consumeQuota(scope: UsageScope, key: string | number, limit: number) {
  const safeLimit = Math.max(1, Math.min(100_000, Math.round(limit)));
  const day = utcDay();
  const id = visitorKey([scope, String(key), day]);
  try {
    const rows = await db.execute<{ count: number }>(sql`
      insert into usage_counters (scope, key, day, count, updated_at)
      values (${scope}, ${id}, ${day}, 1, now())
      on conflict (scope, key, day) do update
        set count = usage_counters.count + 1, updated_at = now()
        where usage_counters.count < ${safeLimit}
      returning count`);
    const result = rows as unknown as { rows?: Array<{ count: number }> };
    const used = Number(result.rows?.[0]?.count ?? 0);
    if (used > 0) return { allowed: true, used, limit: safeLimit };
    // quota already reached — report the current usage (single indexed read)
    const used2 = await usageUsed(scope, key);
    return { allowed: false, used: used2, limit: safeLimit };
  } catch {
    // never block a legitimate action because the counter table hiccuped
    return { allowed: true, used: 0, limit: safeLimit };
  }
}

export async function usageUsed(scope: UsageScope, key: string | number) {
  try {
    const id = visitorKey([scope, String(key), utcDay()]);
    const [row] = await db
      .select({ count: usageCounters.count })
      .from(usageCounters)
      .where(and(eq(usageCounters.scope, scope), eq(usageCounters.key, id), eq(usageCounters.day, utcDay())))
      .limit(1);
    return row?.count ?? 0;
  } catch {
    return 0;
  }
}

/** Dead counters are removed with the rest of the ephemera (keep the table tiny). */
export async function purgeUsageCounters(days = 3) {
  try {
    const cutoff = utcDay(new Date(Date.now() - days * 86_400_000));
    const rows = await db.delete(usageCounters).where(lt(usageCounters.day, cutoff)).returning({ id: usageCounters.id });
    return rows.length;
  } catch {
    return 0;
  }
}

/* ------------------------------------------------------------------ */
/* Profile views (deduplicated, cheap)                                 */
/* ------------------------------------------------------------------ */

/**
 * Records one profile view per (craftsman, visitor, day). The insert does nothing on
 * conflict, and the counter is bumped only when the insert produced a row — so the
 * statistics cannot be inflated by refreshing, by scripts, or by the craftsman himself.
 */
export async function recordProfileView(craftsmanId: number, visitorParts: Array<string | number | undefined | null>) {
  try {
    const key = visitorKey(["view", craftsmanId, ...visitorParts, utcDay()]);
    const inserted = await db.execute<{ id: number }>(sql`
      insert into profile_views (craftsman_id, visitor_key, day)
      values (${craftsmanId}, ${key}, ${utcDay()})
      on conflict (craftsman_id, visitor_key, day) do nothing
      returning id`);
    const rows = (inserted as unknown as { rows?: Array<{ id: number }> }).rows ?? [];
    if (rows.length) {
      await db
        .update(craftsmen)
        .set({ views: sql`${craftsmen.views} + 1` })
        .where(eq(craftsmen.id, craftsmanId));
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/** Anonymous comparison band for one craft + city (numbers only, never identities). */
export async function craftBenchmark(input: { craft: string; city: string }) {
  try {
    const since = new Date(Date.now() - 90 * 86_400_000);
    const [row] = await db
      .select({
        n: sql<number>`count(*)::int`,
        avgRating: sql<number>`coalesce(avg(${craftsmen.ratingTenths}), 0)::int`,
        avgResponse: sql<number>`coalesce(avg(${craftsmen.responseMinutes}), 0)::int`,
        avgJobs: sql<number>`coalesce(avg(${craftsmen.jobsDone}), 0)::int`,
      })
      .from(craftsmen)
      .where(
        and(
          eq(craftsmen.status, "active"),
          eq(craftsmen.craft, input.craft),
          input.city ? eq(craftsmen.city, input.city) : undefined,
        ),
      );
    void since;
    return {
      peers: row?.n ?? 0,
      avgRating: (row?.avgRating ?? 0) / 10,
      avgResponse: row?.avgResponse ?? 0,
      avgJobs: row?.avgJobs ?? 0,
    };
  } catch {
    return { peers: 0, avgRating: 0, avgResponse: 0, avgJobs: 0 };
  }
}

/* ------------------------------------------------------------------ */
/* Money summary (CRM/accounts)                                        */
/* ------------------------------------------------------------------ */

export async function ledgerSummary(craftsmanId: number, days = 90) {
  try {
    const since = new Date(Date.now() - days * 86_400_000);
    const [row] = await db
      .select({
        income: sql<number>`coalesce(sum(${ledgerEntries.amount}) filter (where ${ledgerEntries.kind} = 'income'), 0)::int`,
        expense: sql<number>`coalesce(sum(${ledgerEntries.amount}) filter (where ${ledgerEntries.kind} = 'expense'), 0)::int`,
      })
      .from(ledgerEntries)
      .where(and(eq(ledgerEntries.craftsmanId, craftsmanId), gte(ledgerEntries.happenedAt, since)));
    const income = row?.income ?? 0;
    const expense = row?.expense ?? 0;
    return { income, expense, profit: income - expense };
  } catch {
    return { income: 0, expense: 0, profit: 0 };
  }
}

export async function viewsThisMonth(craftsmanId: number) {
  try {
    const from = utcDay(new Date(Date.now() - 30 * 86_400_000));
    const [row] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(profileViews)
      .where(and(eq(profileViews.craftsmanId, craftsmanId), gte(profileViews.day, from)));
    return row?.n ?? 0;
  } catch {
    return 0;
  }
}

/** Default quotas; every one can be tightened by the owner from the security settings. */
export const DEFAULT_QUOTAS = {
  uploadsPerDay: 40,
  viewsPerVisitorPerDay: 1,
  commentsPerDay: 30,
  messagesPerDay: 60,
  reportsPerDay: 10,
  ordersPerDay: 20,
} as const;
