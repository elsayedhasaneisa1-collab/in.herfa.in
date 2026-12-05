import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { staff } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission, type PermissionKey } from "@/lib/permissions";

export const PLATFORM_KEYS: PermissionKey[] = [
  "plans.manage",
  "settings.manage",
  "craftsmen.manage",
  "verifications.manage",
  "users.manage",
  "requests.manage",
  "taxonomy.manage",
  "ads.manage",
  "reports.manage",
  "reviews.moderate",
];

export async function getStaffForUser(userId: number) {
  const rows = await db.select().from(staff).where(eq(staff.userId, userId)).limit(1);
  return rows[0] ?? null;
}

/**
 * Guard used by every mutating action.
 * - platform admin (مالك المنصة): everything
 * - workspace owner (حساب حرفي): everything except platform level keys
 * - team member: only the permissions granted by the owner
 */
export async function requirePermission(key: PermissionKey) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "customer") redirect("/account");

  if (user.role === "admin") {
    return { user, staff: null, permissions: null as string[] | null };
  }

  if (user.role === "staff") {
    const row = await getStaffForUser(user.id);
    const permissions = row?.permissions ?? [];
    if (!hasPermission(permissions, key)) redirect("/dashboard?denied=1");
    return { user, staff: row, permissions };
  }

  if (PLATFORM_KEYS.includes(key)) redirect("/dashboard?denied=1");
  return { user, staff: null, permissions: null as string[] | null };
}
