import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { craftsmen, notifications, users } from "@/db/schema";

export type NotificationInput = {
  title: string;
  body?: string;
  link?: string;
  type?: string;
};

function safeInternalLink(value: string | undefined) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return "/";
  return value.slice(0, 500);
}

export async function notifyUser(userId: number | null | undefined, input: NotificationInput) {
  if (!userId || !Number.isInteger(userId) || userId <= 0) return;
  await db.insert(notifications).values({
    userId,
    title: input.title.slice(0, 180),
    body: (input.body ?? "").slice(0, 1000),
    link: safeInternalLink(input.link),
    type: (input.type ?? "system").slice(0, 40),
    isRead: false,
  });
}

/** Sends platform activity to every active owner and authorized platform administrator. */
export async function notifyPlatform(input: NotificationInput) {
  const recipients = await db
    .select({ id: users.id })
    .from(users)
    .where(
      and(
        inArray(users.role, ["owner", "admin", "moderator"]),
        eq(users.status, "active"),
      ),
    );
  const userIds = [...new Set(recipients.map((row) => row.id))];
  if (!userIds.length) return;

  await db.insert(notifications).values(
    userIds.map((userId) => ({
      userId,
      title: input.title.slice(0, 180),
      body: (input.body ?? "").slice(0, 1000),
      link: safeInternalLink(input.link),
      type: (input.type ?? "system").slice(0, 40),
      isRead: false,
    })),
  );
}

export async function notifyCraftsman(craftsmanId: number, input: NotificationInput) {
  if (!Number.isInteger(craftsmanId) || craftsmanId <= 0) return;
  const [craftsman] = await db
    .select({ userId: craftsmen.userId })
    .from(craftsmen)
    .where(eq(craftsmen.id, craftsmanId))
    .limit(1);
  if (craftsman?.userId) await notifyUser(craftsman.userId, input);
}
