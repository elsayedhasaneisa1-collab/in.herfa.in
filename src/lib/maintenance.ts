import { lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { leads, serviceRequests } from "@/db/schema";
import { getSettings } from "@/lib/settings";

let lastPurge = 0;
const PURGE_INTERVAL_MS = 60 * 60 * 1000; // at most once per hour per instance

/**
 * Space-saving engineering: problem photos carry an admin-controlled expiry.
 * Expired references are cleared from the DB (storage objects are removed by
 * the cron route). Runs lazily, rate-limited to once/hour to protect the DB.
 */
export async function purgeExpiredAttachments(force = false) {
  const now = Date.now();
  if (!force && now - lastPurge < PURGE_INTERVAL_MS) return { leads: 0, requests: 0 };
  lastPurge = now;
  const cutoff = new Date();
  const [l, r] = await Promise.all([
    db
      .update(leads)
      .set({ attachments: sql`'[]'::jsonb` })
      .where(lt(leads.attachmentsExpireAt, cutoff))
      .returning({ id: leads.id }),
    db
      .update(serviceRequests)
      .set({ attachments: sql`'[]'::jsonb` })
      .where(lt(serviceRequests.attachmentsExpireAt, cutoff))
      .returning({ id: serviceRequests.id }),
  ]);
  return { leads: l.length, requests: r.length };
}

export function attachmentExpiryDate(ttlDays: number) {
  const days = Math.min(365, Math.max(1, ttlDays || 14));
  return new Date(Date.now() + days * 86_400_000);
}

export async function currentAttachmentExpiry() {
  const settings = await getSettings();
  return attachmentExpiryDate(settings.attachmentTtlDays);
}
