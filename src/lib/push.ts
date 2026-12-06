import { createHash } from "node:crypto";
import { and, eq, inArray, lt, notInArray, sql } from "drizzle-orm";
import webpush from "web-push";
import { db } from "@/db";
import { appSecrets, pushSubscriptions } from "@/db/schema";
import { SITE_URL } from "@/lib/site-url";
import { forgetNotifications } from "@/lib/notif-cache";

/**
 * Web Push (VAPID) delivery.
 *  - Keys come from env (VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY) or are generated once
 *    and kept in the server-only `app_secrets` table — never in site settings.
 *  - Only allow-listed push-service hosts can be stored (prevents SSRF via fake endpoints).
 *  - Dead endpoints (404/410) are deleted in one batched query → the table never bloats.
 *  - Bounded: max devices per user, max recipients per send, limited concurrency, short timeout.
 */

export const MAX_DEVICES_PER_USER = 8;
const MAX_RECIPIENTS = 500;
const MAX_SUBSCRIPTIONS_PER_SEND = 1500;
const CONCURRENCY = 12;
const SEND_TIMEOUT_MS = 8_000;

const PUSH_HOSTS = [
  "fcm.googleapis.com",
  "android.googleapis.com",
  "updates.push.services.mozilla.com",
  "push.services.mozilla.com",
  "notify.windows.com",
  "push.apple.com",
];

export function pushDisabled() {
  return process.env.PUSH_DISABLED === "1";
}

export function isAllowedPushEndpoint(raw: string): boolean {
  if (typeof raw !== "string" || raw.length > 1024) return false;
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" || u.username || u.password || (u.port && u.port !== "443")) return false;
    const host = u.hostname.toLowerCase();
    return PUSH_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

const B64URL = /^[A-Za-z0-9_-]+={0,2}$/;
export function validPushKeys(p256dh: unknown, auth: unknown): p256dh is string {
  return (
    typeof p256dh === "string" &&
    typeof auth === "string" &&
    p256dh.length >= 80 &&
    p256dh.length <= 120 &&
    auth.length >= 16 &&
    auth.length <= 40 &&
    B64URL.test(p256dh) &&
    B64URL.test(auth)
  );
}

/** Opaque, non-reversible per-session marker used by the client to re-sync once per login. */
export function pushSyncKey(sessionToken: string) {
  return sessionToken ? createHash("sha256").update(`push:${sessionToken}`).digest("hex").slice(0, 16) : "";
}

type Vapid = { publicKey: string; privateKey: string };
let vapidPromise: Promise<Vapid | null> | null = null;

async function loadVapid(): Promise<Vapid | null> {
  const envPub = process.env.VAPID_PUBLIC_KEY?.trim();
  const envPriv = process.env.VAPID_PRIVATE_KEY?.trim();
  if (envPub && envPriv) return { publicKey: envPub, privateKey: envPriv };
  const read = async () => {
    const [row] = await db
      .select({ value: appSecrets.value })
      .from(appSecrets)
      .where(eq(appSecrets.key, "vapid"))
      .limit(1);
    if (!row) return null;
    const parsed = JSON.parse(row.value) as Vapid;
    return parsed.publicKey && parsed.privateKey ? parsed : null;
  };
  const existing = await read();
  if (existing) return existing;
  const generated = webpush.generateVAPIDKeys();
  // Race-safe: concurrent instances keep whichever row was written first.
  await db
    .insert(appSecrets)
    .values({ key: "vapid", value: JSON.stringify(generated) })
    .onConflictDoNothing();
  return read();
}

export async function getVapid(): Promise<Vapid | null> {
  if (pushDisabled()) return null;
  if (!vapidPromise) {
    vapidPromise = loadVapid().catch((error) => {
      console.error("[push] VAPID unavailable", error instanceof Error ? error.message : error);
      vapidPromise = null; // retry on the next call
      return null;
    });
  }
  return vapidPromise;
}

function vapidSubject() {
  const s = process.env.VAPID_SUBJECT?.trim();
  if (s && (/^mailto:/.test(s) || /^https:\/\//.test(s))) return s;
  return SITE_URL;
}

export type PushPayload = { title: string; body?: string; link?: string; type?: string };

function safeLink(link?: string) {
  return link && link.startsWith("/") && !link.startsWith("//") ? link.slice(0, 300) : "/notifications";
}

async function runLimited<T>(items: T[], worker: (item: T) => Promise<void>) {
  let i = 0;
  const lanes = Array.from({ length: Math.min(CONCURRENCY, items.length) }, async () => {
    while (i < items.length) {
      const item = items[i++];
      await worker(item);
    }
  });
  await Promise.all(lanes);
}

/** Deliver to every registered device of the given users. Never throws. */
export async function sendPushToUsers(userIds: number[], payload: PushPayload) {
  try {
    const ids = [...new Set(userIds.filter((id) => Number.isInteger(id) && id > 0))].slice(0, MAX_RECIPIENTS);
    if (!ids.length || pushDisabled()) return { sent: 0, removed: 0 };
    const vapid = await getVapid();
    if (!vapid) return { sent: 0, removed: 0 };
    const subs = await db
      .select({
        id: pushSubscriptions.id,
        endpoint: pushSubscriptions.endpoint,
        p256dh: pushSubscriptions.p256dh,
        auth: pushSubscriptions.auth,
      })
      .from(pushSubscriptions)
      .where(inArray(pushSubscriptions.userId, ids))
      .limit(MAX_SUBSCRIPTIONS_PER_SEND);
    if (!subs.length) return { sent: 0, removed: 0 };

    const body = JSON.stringify({
      title: payload.title.slice(0, 120),
      body: (payload.body ?? "").slice(0, 240),
      link: safeLink(payload.link),
      tag: (payload.type ?? "system").slice(0, 40),
    });
    const options: webpush.RequestOptions = {
      TTL: 60 * 60 * 24,
      urgency: "normal",
      timeout: SEND_TIMEOUT_MS,
      vapidDetails: { subject: vapidSubject(), publicKey: vapid.publicKey, privateKey: vapid.privateKey },
    };
    const dead: number[] = [];
    let sent = 0;
    await runLimited(subs, async (s) => {
      if (!isAllowedPushEndpoint(s.endpoint)) {
        dead.push(s.id);
        return;
      }
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          body,
          options,
        );
        sent++;
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410 || status === 400 || status === 403) dead.push(s.id);
      }
    });
    if (dead.length) await db.delete(pushSubscriptions).where(inArray(pushSubscriptions.id, dead));
    return { sent, removed: dead.length };
  } catch (error) {
    console.error("[push] send failed", error instanceof Error ? error.message : error);
    return { sent: 0, removed: 0 };
  }
}

/**
 * Fire push after the response is sent (Next `after`) so user actions never wait on
 * push services. Falls back to a detached promise outside a request scope.
 */
export function schedulePush(userIds: number[], payload: PushPayload) {
  if (!userIds.length || pushDisabled()) return;
  const task = () => sendPushToUsers(userIds, payload).then(() => undefined);
  import("next/server")
    .then(({ after }) => {
      try {
        after(task);
      } catch {
        void task();
      }
    })
    .catch(() => void task());
}

export async function saveSubscription(input: {
  userId: number;
  sessionId: string | null;
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent: string;
}) {
  const now = new Date();
  await db
    .insert(pushSubscriptions)
    .values({ ...input, userAgent: input.userAgent.slice(0, 200), lastUsedAt: now })
    .onConflictDoUpdate({
      target: pushSubscriptions.endpoint,
      set: {
        userId: input.userId,
        sessionId: input.sessionId,
        p256dh: input.p256dh,
        auth: input.auth,
        userAgent: input.userAgent.slice(0, 200),
        lastUsedAt: now,
      },
    });
  // Keep only the newest N devices per user (single bounded query).
  const keep = db
    .select({ id: pushSubscriptions.id })
    .from(pushSubscriptions)
    .where(eq(pushSubscriptions.userId, input.userId))
    .orderBy(sql`${pushSubscriptions.lastUsedAt} desc`)
    .limit(MAX_DEVICES_PER_USER);
  await db
    .delete(pushSubscriptions)
    .where(and(eq(pushSubscriptions.userId, input.userId), notInArray(pushSubscriptions.id, keep)));
}

export async function removeSubscription(userId: number, endpoint: string) {
  await db
    .delete(pushSubscriptions)
    .where(and(eq(pushSubscriptions.userId, userId), eq(pushSubscriptions.endpoint, endpoint)));
}

export async function countUserDevices(userId: number) {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(pushSubscriptions)
    .where(eq(pushSubscriptions.userId, userId));
  return row?.n ?? 0;
}

/** Maintenance: drop devices not seen for 60 days. */
export async function purgeStalePushSubscriptions() {
  const cutoff = new Date(Date.now() - 60 * 86_400_000);
  const rows = await db
    .delete(pushSubscriptions)
    .where(lt(pushSubscriptions.lastUsedAt, cutoff))
    .returning({ id: pushSubscriptions.id });
  return rows.length;
}

/** Forward freshly inserted notification rows to Web Push (grouped by identical content). */
export function pushNotificationRows(
  rows: Array<{ userId: number; title: string; body?: string | null; link?: string | null; type?: string | null }>,
) {
  const groups = new Map<string, { ids: number[]; payload: PushPayload }>();
  for (const r of rows) {
    const payload = { title: r.title, body: r.body ?? "", link: r.link ?? "", type: r.type ?? "system" };
    const key = JSON.stringify(payload);
    const g = groups.get(key) ?? { ids: [], payload };
    g.ids.push(r.userId);
    groups.set(key, g);
  }
  forgetNotifications(rows.map((r) => r.userId));
  for (const g of groups.values()) schedulePush(g.ids, g.payload);
}
