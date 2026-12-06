import { and, eq, inArray } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { notifications, staff, users } from "@/db/schema";
import type { PermissionKey } from "@/lib/permissions";
import { schedulePush } from "@/lib/push";
import { forgetNotifications } from "@/lib/notif-cache";
export type NotifyPayload = {
  title: string;
  body?: string;
  link?: string;
  type?: string;
};
type Writer = Pick<typeof db, "select" | "insert">;
export async function notifyUser(
  userId: number | null | undefined,
  payload: NotifyPayload,
  conn: Writer = db,
) {
  if (!userId) return;
  await conn.insert(notifications).values({ userId, ...payload });
  // Push to the user's devices after the response (never blocks or fails the action).
  forgetNotifications(userId);
  schedulePush([userId], payload);
}
/** Owners see operational events. Staff only receive the events they were granted. */
export async function notifyPlatformTeam(
  { permission, ...payload }: NotifyPayload & { permission?: PermissionKey },
  conn: Writer = db,
) {
  const owners = await conn
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.role, "owner"), eq(users.status, "active")));
  const ids = new Set(owners.map((r) => r.id));
  if (permission && owners.length) {
    const member = alias(users, "member_account");
    const members = await conn
      .select({ id: member.id, permissions: staff.permissions })
      .from(staff)
      .innerJoin(member, eq(staff.userId, member.id))
      .where(
        and(
          inArray(staff.ownerId, [...ids]),
          eq(staff.status, "active"),
          eq(member.status, "active"),
          inArray(member.role, ["moderator", "staff", "admin"]),
        ),
      );
    for (const row of members)
      if (Array.isArray(row.permissions) && row.permissions.includes(permission)) ids.add(row.id);
  }
  if (ids.size)
    await conn
      .insert(notifications)
      .values([...ids].map((userId) => ({ userId, ...payload })));
  forgetNotifications([...ids]);
  schedulePush([...ids], payload);
}
