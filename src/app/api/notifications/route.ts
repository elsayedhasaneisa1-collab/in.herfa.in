import { getCurrentUser } from "@/lib/auth";
import { getUnreadNotificationsCount, getUserNotifications } from "@/lib/data";
export const dynamic = "force-dynamic";
export async function GET() {
  const user = await getCurrentUser();
  if (!user)
    return Response.json(
      { error: "unauthorized" },
      { status: 401, headers: { "Cache-Control": "private, no-store" } },
    );
  const [items, unread] = await Promise.all([
    getUserNotifications(user.id, 18),
    getUnreadNotificationsCount(user.id),
  ]);
  return Response.json(
    { items, unread },
    { headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } },
  );
}
