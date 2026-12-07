import { and, lt, isNotNull, sql } from "drizzle-orm";
import { purgeDeadDiscountCodes } from "@/lib/store";
import { purgeStalePushSubscriptions } from "@/lib/push";
import { db } from "@/db";
import { leads, loginAttempts, notifications, passwordResets, serviceRequests, sessions } from "@/db/schema";
import { getSettings } from "@/lib/settings";
import { expireStalePayments } from "@/lib/payments";

let lastPurge = 0;
const PURGE_INTERVAL_MS = 60 * 60 * 1000; // at most once per hour per instance

/**
 * Housekeeping that is safe by design:
 *  - expired problem photos are cleared from the DB (references only)
 *  - expired sessions / reset tokens / old login attempts are deleted
 *  - stale pending payment requests are marked EXPIRED (never deleted)
 * Financial records, requests and audit logs are NEVER removed.
 */
export async function purgeExpiredAttachments(force = false) {
  if (!force && Date.now() - lastPurge < PURGE_INTERVAL_MS) {
    return { leads: 0, requests: 0 };
  }
  lastPurge = Date.now();
  const cutoff = new Date();
  const [l, r] = await Promise.all([
    db
      .update(leads)
      .set({ attachments: sql`'[]'::jsonb` })
      .where(and(isNotNull(leads.attachmentsExpireAt), lt(leads.attachmentsExpireAt, cutoff)))
      .returning({ id: leads.id }),
    db
      .update(serviceRequests)
      .set({ attachments: sql`'[]'::jsonb` })
      .where(and(isNotNull(serviceRequests.attachmentsExpireAt), lt(serviceRequests.attachmentsExpireAt, cutoff)))
      .returning({ id: serviceRequests.id }),
  ]);
  return { leads: l.length, requests: r.length };
}

export async function purgeSecurityEphemera() {
  const now = new Date();
  const attemptsCutoff = new Date(Date.now() - 30 * 86_400_000);
  const [s1, s2, s3] = await Promise.all([
    db.delete(sessions).where(lt(sessions.expiresAt, now)).returning({ id: sessions.id }),
    db.delete(passwordResets).where(lt(passwordResets.expiresAt, now)).returning({ id: passwordResets.id }),
    db.delete(loginAttempts).where(lt(loginAttempts.createdAt, attemptsCutoff)).returning({ id: loginAttempts.id }),
  ]);
  const expiredPayments = await expireStalePayments();
  const pushDevices = await purgeStalePushSubscriptions().catch(() => 0);
  await purgeDeadDiscountCodes(); // expired / used-up codes are removed permanently
  return { sessions: s1.length, resets: s2.length, attempts: s3.length, expiredPayments, pushDevices };
}

export function attachmentExpiryDate(ttlDays: number) {
  const days = Math.min(365, Math.max(1, ttlDays || 14));
  return new Date(Date.now() + days * 86_400_000);
}

export async function currentAttachmentExpiry() {
  const settings = await getSettings();
  return attachmentExpiryDate(settings.attachmentTtlDays);
}

/* ------------------------------------------------------------------ */
/* Notifications: 48-hour lifespan                                      */
/* ------------------------------------------------------------------ */

/** Notifications are ephemeral: everything older than two days goes, read or unread. */
export const NOTIFICATION_TTL_HOURS = 48;

/** Oldest createdAt still visible — readers filter with it so nothing older ever shows. */
export function notificationCutoff() {
  return new Date(Date.now() - NOTIFICATION_TTL_HOURS * 60 * 60 * 1000);
}
const NOTIFICATION_SWEEP_MS = 60 * 60 * 1000; // at most one sweep per hour per instance
const NOTIFICATION_BATCH = 5000;
let lastNotificationSweep = 0;

/**
 * Deletes notifications older than NOTIFICATION_TTL_HOURS in one bounded statement.
 * Silent by design: no banner, no toast, no explanation anywhere in the UI.
 * `force` is for the cron job; request paths use the hourly throttle.
 */
export async function purgeOldNotifications(force = false) {
  if (!force && Date.now() - lastNotificationSweep < NOTIFICATION_SWEEP_MS) return 0;
  lastNotificationSweep = Date.now();
  try {
    const result = await db.execute(sql`
      delete from notifications
      where id in (
        select id from notifications
        where created_at < now() - (${NOTIFICATION_TTL_HOURS} || ' hours')::interval
        order by id
        limit ${NOTIFICATION_BATCH}
      )`);
    return Number((result as unknown as { rowCount?: number })?.rowCount ?? 0);
  } catch {
    return 0;
  }
}
