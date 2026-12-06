/**
 * Anti-tampering / anti-abuse core.
 *
 * What counts as tampering: an authenticated account (or a guest) reaching for a route,
 * action or permission that the RBAC in `src/lib/guard.ts` says it does not have — the
 * dashboard sections of the owner/platform team, other people's workspaces, owner-only
 * keys, cross-origin API calls, malformed payloads and forged role claims.
 *
 * Policy (owner-tunable constants below):
 *  - every strike is written to `security_events` and the platform team is notified
 *    (in-app + push), so nothing happens out of the owner's sight;
 *  - TWO strikes inside the window suspend a customer / craftsman / workspace-staff
 *    account, delete its sessions (instant sign-out) and notify the administration;
 *  - platform roles (owner / admin / moderator) are NEVER auto-suspended — an attacker
 *    must not be able to lock the platform's own team out. Those strikes are escalated
 *    to the owners as critical events for a human decision;
 *  - guests have no account, so their IP is blocked for a cooldown instead;
 *  - the owner (or anyone granted `users.manage`) can reinstate from
 *    /dashboard/security, and every reinstatement is audited.
 */
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import { craftsmen, securityEvents, sessions, users } from "@/db/schema";
import { forgetUserSessions } from "@/lib/auth";
import { logAdminAction, logSecurityEvent } from "@/lib/audit";
import { notifyPlatformTeam, notifyUser } from "@/lib/notify";
import { normalizeRole } from "@/lib/permissions";

/** Two failed attempts and the account is suspended (owner's policy). */
export const TAMPER_STRIKE_LIMIT = 2;
export const TAMPER_WINDOW_MINUTES = 15;
/** Guests: how long an IP stays blocked after the same number of strikes. */
export const GUEST_BLOCK_MINUTES = 30;

export type TamperKind =
  | "route.denied"
  | "action.denied"
  | "origin.violation"
  | "payload.invalid"
  | "role.forgery";

export const TAMPER_KIND_LABEL: Record<TamperKind, string> = {
  "route.denied": "محاولة دخول مسار محظور",
  "action.denied": "محاولة تنفيذ عملية بلا صلاحية",
  "origin.violation": "طلب من مصدر خارجي",
  "payload.invalid": "بيانات مرسلة تالفة",
  "role.forgery": "محاولة انتحال دور",
};

/* In-memory guest bookkeeping: cheap, per instance, and never touches the database. */
const guestStrikes = new Map<string, { count: number; resetAt: number }>();
const blockedIps = new Map<string, number>();
const MAX_TRACKED = 20_000;

export function isIpBlocked(ip: string) {
  const until = blockedIps.get(ip);
  if (!until) return false;
  if (Date.now() > until) {
    blockedIps.delete(ip);
    return false;
  }
  return true;
}

function bumpGuest(ip: string) {
  if (guestStrikes.size > MAX_TRACKED) guestStrikes.clear();
  if (blockedIps.size > MAX_TRACKED) blockedIps.clear();
  const now = Date.now();
  const entry = guestStrikes.get(ip);
  if (!entry || now > entry.resetAt) {
    guestStrikes.set(ip, { count: 1, resetAt: now + TAMPER_WINDOW_MINUTES * 60_000 });
    return 1;
  }
  entry.count += 1;
  return entry.count;
}

export type TamperInput = {
  kind: TamperKind;
  path: string;
  userId?: number | null;
  role?: string | null;
  detail?: string;
  ip?: string;
};

export type TamperResult = {
  strikes: number;
  suspended: boolean;
  blocked: boolean;
  escalated: boolean;
};

/**
 * Record one tampering attempt and apply the policy. Never throws: protection must not
 * become the reason a request fails.
 */
export async function registerTamper(input: TamperInput): Promise<TamperResult> {
  const none: TamperResult = { strikes: 0, suspended: false, blocked: false, escalated: false };
  try {
    const ip = (input.ip ?? "").slice(0, 60);
    const path = (input.path ?? "").slice(0, 250);
    const label = TAMPER_KIND_LABEL[input.kind] ?? input.kind;

    /* ── guests: no account to suspend, so the IP pays ───────────────────── */
    if (!input.userId) {
      const strikes = ip ? bumpGuest(ip) : 1;
      await logSecurityEvent({
        type: "request.denied",
        severity: strikes >= TAMPER_STRIKE_LIMIT ? "critical" : "warning",
        path,
        message: `${label} (guest, ${strikes}/${TAMPER_STRIKE_LIMIT})`,
        meta: { kind: input.kind, detail: input.detail ?? "", strikes, guest: true },
        ip,
      });
      if (strikes >= TAMPER_STRIKE_LIMIT && ip) {
        blockedIps.set(ip, Date.now() + GUEST_BLOCK_MINUTES * 60_000);
        guestStrikes.delete(ip);
        await notifyPlatformTeam({
          permission: "security.view",
          type: "system",
          title: "محاولة تلاعب من زائر — تم حظر العنوان",
          body: `${label} على ${path} • ${strikes} محاولات • حظر ${GUEST_BLOCK_MINUTES} دقيقة.`,
          link: "/dashboard/security",
        });
        return { strikes, suspended: false, blocked: true, escalated: false };
      }
      return { ...none, strikes };
    }

    /* ── signed-in accounts ──────────────────────────────────────────────── */
    await logSecurityEvent({
      type: "request.denied",
      severity: "warning",
      userId: input.userId,
      path,
      message: label,
      meta: { kind: input.kind, detail: input.detail ?? "", role: input.role ?? "" },
      ip,
    });

    const since = new Date(Date.now() - TAMPER_WINDOW_MINUTES * 60_000);
    const [row] = await db
      .select({ strikes: sql<number>`count(*)::int` })
      .from(securityEvents)
      .where(
        and(
          eq(securityEvents.type, "request.denied"),
          eq(securityEvents.userId, input.userId),
          gte(securityEvents.createdAt, since),
        ),
      );
    const strikes = row?.strikes ?? 1;

    const [account] = await db
      .select({ id: users.id, name: users.name, email: users.email, role: users.role, status: users.status })
      .from(users)
      .where(eq(users.id, input.userId))
      .limit(1);
    if (!account) return { ...none, strikes };
    const role = normalizeRole(account.role);

    /* Tell the owner's team about every attempt — this is the "under the owner's eye" part. */
    await notifyPlatformTeam({
      permission: "security.view",
      type: "system",
      title: strikes >= TAMPER_STRIKE_LIMIT ? "تلاعب مؤكد — تم إيقاف الحساب" : "محاولة تلاعب على المنصة",
      body: `${account.name} (${role}) • ${label} • ${path} • المحاولة ${strikes} من ${TAMPER_STRIKE_LIMIT}.`,
      link: "/dashboard/security",
    });

    if (strikes < TAMPER_STRIKE_LIMIT) return { ...none, strikes };

    /* Platform roles are never auto-suspended: an attacker could otherwise lock the team out. */
    if (role === "owner" || role === "admin" || role === "moderator") {
      await logSecurityEvent({
        type: "request.denied",
        severity: "critical",
        userId: account.id,
        path,
        message: `repeated tampering by a platform role (${role}) — owner decision required`,
        meta: { kind: input.kind, strikes, autoSuspended: false },
        ip,
      });
      await notifyPlatformTeam({
        permission: "users.manage",
        type: "system",
        title: "⚠ تلاعب متكرر من حساب إداري",
        body: `${account.name} (${role}) حاول ${strikes} مرات. الحساب لم يُوقف تلقائياً — راجعه من لوحة الأمان.`,
        link: "/dashboard/security",
      });
      return { strikes, suspended: false, blocked: false, escalated: true };
    }

    if (account.status !== "active") return { ...none, strikes, suspended: true };

    /* Suspend + sign the account out of every device. */
    await db.update(users).set({ status: "suspended" }).where(eq(users.id, account.id));
    if (role === "craftsman") {
      await db
        .update(craftsmen)
        .set({ status: "suspended" })
        .where(and(eq(craftsmen.userId, account.id), eq(craftsmen.status, "active")));
    }
    await db.delete(sessions).where(eq(sessions.userId, account.id));
    forgetUserSessions(account.id);

    await logSecurityEvent({
      type: "request.denied",
      severity: "critical",
      userId: account.id,
      path,
      message: `account suspended automatically after ${strikes} tampering attempts`,
      meta: { kind: input.kind, strikes, autoSuspended: true },
      ip,
    });
    await logAdminAction({
      actorId: account.id,
      actorRole: "system",
      action: "security.auto_suspend",
      targetType: "user",
      targetId: account.id,
      meta: { kind: input.kind, strikes, path, role },
    });
    await notifyUser(account.id, {
      type: "system",
      title: "تم إيقاف حسابك مؤقتاً",
      body: "رصدنا محاولات وصول لمسارات أو عمليات مش مصرّح بيها. الحساب موقوف — تواصل مع الدعم للمراجعة.",
      link: "/login",
    });
    await notifyPlatformTeam({
      permission: "users.manage",
      type: "system",
      title: "تم إيقاف حساب بسبب التلاعب",
      body: `${account.name} (${role}) • ${strikes} محاولات على ${path}. تقدر ترجّعه من لوحة الأمان.`,
      link: "/dashboard/security",
    });
    return { strikes, suspended: true, blocked: false, escalated: false };
  } catch (error) {
    console.error("[tamper] protection failed", error instanceof Error ? error.message : error);
    return none;
  }
}


/* ------------------------------------------------------------------ */
/* Owner visibility + reinstatement                                     */
/* ------------------------------------------------------------------ */

/** Recent tampering attempts with the actor's name/role — the owner's watch list. */
export async function tamperOverview(limit = 25) {
  const size = Math.min(100, Math.max(5, limit));
  try {
    const [events, suspended] = await Promise.all([
      db
        .select({
          id: securityEvents.id,
          path: securityEvents.path,
          message: securityEvents.message,
          severity: securityEvents.severity,
          createdAt: securityEvents.createdAt,
          meta: securityEvents.meta,
          userId: securityEvents.userId,
          name: users.name,
          email: users.email,
          role: users.role,
        })
        .from(securityEvents)
        .leftJoin(users, sql`${users.id} = ${securityEvents.userId}`)
        .where(eq(securityEvents.type, "request.denied"))
        .orderBy(desc(securityEvents.createdAt))
        .limit(size),
      db
        .select({ id: users.id, name: users.name, email: users.email, role: users.role })
        .from(users)
        .where(eq(users.status, "suspended"))
        .orderBy(desc(users.id))
        .limit(20),
    ]);
    return { events, suspended };
  } catch {
    return { events: [], suspended: [] };
  }
}

/** Strike count still live for one account (used before deciding to block a screen). */
export async function tamperStrikes(userId: number) {
  try {
    const since = new Date(Date.now() - TAMPER_WINDOW_MINUTES * 60_000);
    const [row] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(securityEvents)
      .where(
        and(
          eq(securityEvents.type, "request.denied"),
          eq(securityEvents.userId, userId),
          gte(securityEvents.createdAt, since),
        ),
      );
    return row?.n ?? 0;
  } catch {
    return 0;
  }
}

/**
 * Reinstate a suspended account. Only reachable through `users.manage`, always audited,
 * and the account holder is told what happened.
 */
export async function reinstateAccount(actorId: number, actorRole: string, userId: number) {
  const [account] = await db
    .select({ id: users.id, name: users.name, status: users.status })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!account || account.status !== "suspended") return false;
  await db.update(users).set({ status: "active" }).where(eq(users.id, account.id));
  await db
    .update(craftsmen)
    .set({ status: "active" })
    .where(and(eq(craftsmen.userId, account.id), eq(craftsmen.status, "suspended")));
  await logAdminAction({
    actorId,
    actorRole,
    action: "security.reinstate",
    targetType: "user",
    targetId: account.id,
    meta: { previousStatus: account.status },
  });
  await notifyUser(account.id, {
    type: "system",
    title: "تم إعادة تفعيل حسابك",
    body: "الإدارة راجعت الإيقاف ورجّعت حسابك. تقدر تسجّل الدخول من جديد.",
    link: "/login",
  });
  return true;
}

/** The policy in one place so the dashboard and the docs can never drift apart.
 *  (Lives here, not in the "use server" actions file: those may export async functions only.) */
export const TAMPER_POLICY = {
  strikes: TAMPER_STRIKE_LIMIT,
  windowMinutes: TAMPER_WINDOW_MINUTES,
};
