// Earlier integrations can retain their imports; delivery still obeys workspace scope.
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { craftsmen } from "@/db/schema";
import {
  notifyUser,
  notifyPlatformTeam,
  type NotifyPayload,
} from "@/lib/notify";
export type NotificationInput = NotifyPayload;
export { notifyUser };
export const notifyPlatform = notifyPlatformTeam;
export async function notifyCraftsman(id: number, payload: NotificationInput) {
  const [row] = await db
    .select({ id: craftsmen.userId })
    .from(craftsmen)
    .where(eq(craftsmen.id, id))
    .limit(1);
  await notifyUser(row?.id, payload);
}
