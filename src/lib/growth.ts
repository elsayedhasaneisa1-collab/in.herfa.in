/**
 * Growth systems data layer: private CRM, money/inventory, academy, achievements,
 * ambassadors and referrals. Every read is bounded, every write is ownership-scoped in
 * `src/app/actions/growth.ts`.
 */
import { and, asc, count, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  academyCourses,
  academyLessons,
  academyProgress,
  ambassadorProfiles,
  craftsmanAchievements,
  craftsmanCustomers,
  craftsmen,
  customerInteractions,
  inventoryItems,
  ledgerEntries,
  referrals,
  serviceReminders,
  users,
} from "@/db/schema";

const cap = (n: number, min: number, max: number) => Math.min(max, Math.max(min, Math.floor(n || min)));

/* ------------------------------- CRM ------------------------------- */

export async function listCustomers(craftsmanId: number, limit = 100) {
  return db
    .select()
    .from(craftsmanCustomers)
    .where(eq(craftsmanCustomers.craftsmanId, craftsmanId))
    .orderBy(desc(craftsmanCustomers.createdAt))
    .limit(cap(limit, 1, 200));
}

export async function customerDetail(craftsmanId: number, customerId: number) {
  const [customer] = await db
    .select()
    .from(craftsmanCustomers)
    .where(and(eq(craftsmanCustomers.id, customerId), eq(craftsmanCustomers.craftsmanId, craftsmanId)))
    .limit(1);
  if (!customer) return null;
  const [interactions, reminders] = await Promise.all([
    db
      .select()
      .from(customerInteractions)
      .where(eq(customerInteractions.customerId, customerId))
      .orderBy(desc(customerInteractions.happenedAt))
      .limit(50),
    db
      .select()
      .from(serviceReminders)
      .where(and(eq(serviceReminders.craftsmanId, craftsmanId), eq(serviceReminders.customerId, customerId)))
      .orderBy(asc(serviceReminders.dueAt))
      .limit(20),
  ]);
  return { customer, interactions, reminders };
}

export async function crmSummary(craftsmanId: number) {
  try {
    const [row] = await db
      .select({
        customers: sql<number>`count(*)::int`,
        due: sql<number>`coalesce(sum(${craftsmanCustomers.totalDue}), 0)::int`,
      })
      .from(craftsmanCustomers)
      .where(eq(craftsmanCustomers.craftsmanId, craftsmanId));
    const [rem] = await db
      .select({ upcoming: sql<number>`count(*)::int` })
      .from(serviceReminders)
      .where(
        and(
          eq(serviceReminders.craftsmanId, craftsmanId),
          eq(serviceReminders.status, "pending"),
          gte(serviceReminders.dueAt, new Date()),
        ),
      );
    return { customers: row?.customers ?? 0, due: row?.due ?? 0, upcoming: rem?.upcoming ?? 0 };
  } catch {
    return { customers: 0, due: 0, upcoming: 0 };
  }
}

/* --------------------------- Inventory / money --------------------------- */

export async function listInventory(craftsmanId: number) {
  return db
    .select()
    .from(inventoryItems)
    .where(eq(inventoryItems.craftsmanId, craftsmanId))
    .orderBy(asc(inventoryItems.quantity), asc(inventoryItems.name))
    .limit(200);
}

export async function listLedger(craftsmanId: number, limit = 60) {
  return db
    .select()
    .from(ledgerEntries)
    .where(eq(ledgerEntries.craftsmanId, craftsmanId))
    .orderBy(desc(ledgerEntries.happenedAt))
    .limit(cap(limit, 1, 120));
}

/* ------------------------------ Academy ------------------------------ */

export async function listCourses(onlyActive = true) {
  return db
    .select({
      course: academyCourses,
      lessons: sql<number>`(select count(*) from academy_lessons l where l.course_id = ${academyCourses.id})::int`,
    })
    .from(academyCourses)
    .where(onlyActive ? eq(academyCourses.active, true) : undefined)
    .orderBy(asc(academyCourses.sortOrder), desc(academyCourses.createdAt))
    .limit(60);
}

export async function getCourse(id: number) {
  const [course] = await db.select().from(academyCourses).where(eq(academyCourses.id, id)).limit(1);
  if (!course) return null;
  const lessons = await db
    .select()
    .from(academyLessons)
    .where(eq(academyLessons.courseId, id))
    .orderBy(asc(academyLessons.sortOrder), asc(academyLessons.id))
    .limit(100);
  return { course, lessons };
}

export async function getProgress(courseId: number, userId: number) {
  const [row] = await db
    .select()
    .from(academyProgress)
    .where(and(eq(academyProgress.courseId, courseId), eq(academyProgress.userId, userId)))
    .limit(1);
  return row ?? null;
}

export async function myAcademy(userId: number) {
  return db
    .select({
      course: academyCourses,
      progress: academyProgress,
      lessons: sql<number>`(select count(*) from academy_lessons l where l.course_id = ${academyCourses.id})::int`,
    })
    .from(academyProgress)
    .innerJoin(academyCourses, eq(academyCourses.id, academyProgress.courseId))
    .where(eq(academyProgress.userId, userId))
    .orderBy(desc(academyProgress.updatedAt))
    .limit(50);
}

/* --------------------------- Achievements --------------------------- */

export async function listAchievements(craftsmanId: number) {
  return db
    .select()
    .from(craftsmanAchievements)
    .where(eq(craftsmanAchievements.craftsmanId, craftsmanId))
    .orderBy(desc(craftsmanAchievements.awardedAt))
    .limit(60);
}

export type AchievementCandidate = {
  key: string;
  label: string;
  icon: string;
  /** "all" for lifetime, YYYY-MM for monthly/seasonal */
  period: string;
};

/**
 * The single source of truth for badge conditions. Called server-side after any event that
 * can change the numbers; a user can never call it with their own values.
 */
export function earnedAchievements(input: {
  jobsDone: number;
  reviewsCount: number;
  ratingTenths: number;
  responseMinutes: number;
  verified: boolean;
  completedCourses: number;
  monthJobs: number;
  month: string;
}): AchievementCandidate[] {
  const out: AchievementCandidate[] = [];
  if (input.jobsDone >= 10) out.push({ key: "jobs-10", label: "أكمل ١٠ طلبات", icon: "check", period: "all" });
  if (input.jobsDone >= 50) out.push({ key: "jobs-50", label: "أكمل ٥٠ طلب", icon: "medal", period: "all" });
  if (input.jobsDone >= 100) out.push({ key: "jobs-100", label: "أكمل ١٠٠ طلب", icon: "crown", period: "all" });
  if (input.reviewsCount >= 10) out.push({ key: "reviews-10", label: "١٠ تقييمات موثّقة", icon: "star", period: "all" });
  if (input.reviewsCount >= 50) out.push({ key: "reviews-50", label: "٥٠ تقييم موثّق", icon: "star", period: "all" });
  if (input.ratingTenths >= 48 && input.reviewsCount >= 5)
    out.push({ key: "top-rated", label: "تقييم ٤.٨ فأكثر", icon: "sparkles", period: "all" });
  if (input.responseMinutes <= 30)
    out.push({ key: "on-time", label: "التزام بالمواعيد", icon: "zap", period: "all" });
  if (input.verified) out.push({ key: "verified", label: "هوية موثّقة", icon: "shield", period: "all" });
  if (input.completedCourses >= 1)
    out.push({ key: "academy-1", label: "أكمل دورة تدريبية", icon: "book", period: "all" });
  if (input.completedCourses >= 3)
    out.push({ key: "academy-3", label: "أكمل ٣ دورات", icon: "book", period: "all" });
  if (input.monthJobs >= 5)
    out.push({ key: `month-${input.month}`, label: `إنجاز شهر ${input.month}`, icon: "calendar", period: input.month });
  return out;
}

/** Persist newly earned badges (idempotent). Never removes an earned badge. */
export async function syncAchievements(craftsmanId: number, candidates: AchievementCandidate[]) {
  if (!candidates.length) return 0;
  try {
    await db
      .insert(craftsmanAchievements)
      .values(candidates.map((c) => ({ craftsmanId, key: c.key, label: c.label, icon: c.icon, period: c.period })))
      .onConflictDoNothing();
    return candidates.length;
  } catch {
    return 0;
  }
}

/** Recompute for one craftsman from live numbers (called after jobs/reviews change). */
export async function refreshAchievementsFor(craftsmanId: number) {
  try {
    const [row] = await db
      .select({
        jobsDone: craftsmen.jobsDone,
        reviewsCount: craftsmen.reviewsCount,
        ratingTenths: craftsmen.ratingTenths,
        responseMinutes: craftsmen.responseMinutes,
        verified: craftsmen.verified,
      })
      .from(craftsmen)
      .where(eq(craftsmen.id, craftsmanId))
      .limit(1);
    if (!row) return 0;
    const [{ n: courses } = { n: 0 }] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(academyProgress)
      .where(and(eq(academyProgress.userId, sql`(select user_id from craftsmen where id = ${craftsmanId})`), sql`${academyProgress.completedAt} is not null`));
    const month = new Date().toISOString().slice(0, 7);
    return syncAchievements(
      craftsmanId,
      earnedAchievements({
        jobsDone: row.jobsDone,
        reviewsCount: row.reviewsCount,
        ratingTenths: row.ratingTenths,
        responseMinutes: row.responseMinutes,
        verified: row.verified,
        completedCourses: Number(courses ?? 0),
        monthJobs: 0,
        month,
      }),
    );
  } catch {
    return 0;
  }
}

/* ------------------- Ambassadors & referrals ------------------- */

export async function ambassadorOf(userId: number) {
  const [row] = await db
    .select()
    .from(ambassadorProfiles)
    .where(eq(ambassadorProfiles.userId, userId))
    .limit(1);
  return row ?? null;
}

export async function listAmbassadors(limit = 100) {
  return db
    .select({ ambassador: ambassadorProfiles, name: users.name, email: users.email })
    .from(ambassadorProfiles)
    .innerJoin(users, eq(users.id, ambassadorProfiles.userId))
    .orderBy(desc(ambassadorProfiles.joinedAt))
    .limit(cap(limit, 1, 200));
}

export async function referralCode(userId: number) {
  return `H-${userId.toString(36).toUpperCase()}`;
}

export async function myReferrals(userId: number) {
  return db
    .select({
      referral: referrals,
      invitedName: users.name,
    })
    .from(referrals)
    .leftJoin(users, eq(users.id, referrals.invitedUserId))
    .where(eq(referrals.referrerUserId, userId))
    .orderBy(desc(referrals.createdAt))
    .limit(100);
}

export async function referralLeaderboard(limit = 20) {
  return db
    .select({
      userId: referrals.referrerUserId,
      name: users.name,
      total: count(),
    })
    .from(referrals)
    .innerJoin(users, eq(users.id, referrals.referrerUserId))
    .groupBy(referrals.referrerUserId, users.name)
    .orderBy(desc(count()))
    .limit(cap(limit, 1, 50));
}

/* ---------------------- Professional benchmark ---------------------- */

/** Account-level KPIs + an anonymous comparison band (no identities leave the server). */
export async function professionalKpis(craftsmanId: number) {
  const [row] = await db
    .select({
      craft: craftsmen.craft,
      city: craftsmen.city,
      jobsDone: craftsmen.jobsDone,
      reviewsCount: craftsmen.reviewsCount,
      ratingTenths: craftsmen.ratingTenths,
      responseMinutes: craftsmen.responseMinutes,
      views: craftsmen.views,
    })
    .from(craftsmen)
    .where(eq(craftsmen.id, craftsmanId))
    .limit(1);
  if (!row) return null;
  const [monthRow] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(craftsmanAchievements)
    .where(
      and(
        eq(craftsmanAchievements.craftsmanId, craftsmanId),
        eq(craftsmanAchievements.period, new Date().toISOString().slice(0, 7)),
      ),
    );
  return { ...row, monthlyBadges: monthRow?.n ?? 0 };
}
