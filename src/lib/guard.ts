import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { craftsmen, staff, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import {
  hasPermission,
  normalizeRole,
  OWNER_ONLY_KEYS,
  PLATFORM_ONLY_KEYS,
  resolvePermissions,
  type PermissionKey,
} from "@/lib/permissions";
import { logSecurityEvent } from "@/lib/audit";

export const PLATFORM_KEYS: PermissionKey[] = PLATFORM_ONLY_KEYS;

export async function getStaffForUser(userId: number) {
  const rows = await db.select({membership:staff}).from(staff).innerJoin(users,eq(staff.ownerId,users.id)).where(and(eq(staff.userId,userId),eq(staff.status,"active"),eq(users.role,"owner"),eq(users.status,"active"))).limit(1);
  return rows[0]?.membership ?? null;
}

/** Effective permissions + role for the current user (server-side only). */
export async function getAccess() {
  const user = await getCurrentUser();
  if (!user) return null;
  const staffRow = await getStaffForUser(user.id);
  const role = normalizeRole(user.role);
  const permissions = new Set(resolvePermissions({
    role,
    staffPermissions: staffRow?.permissions ?? null,
  }));
  if (role === "craftsman") {
    const [profile] = await db.select({status:craftsmen.status}).from(craftsmen).where(eq(craftsmen.userId,user.id)).limit(1);
    if (profile?.status !== "active") permissions.clear();
  }
  return { user, role, staffRow, permissions };
}

/**
 * Guard used by every mutating action.
 * - OWNER: everything
 * - ADMIN / MODERATOR: only what the owner granted (server-side staff row)
 * - CRAFTSMAN: workspace keys only
 * - CUSTOMER: nothing from the dashboard surface
 */
export async function requirePermission(key: PermissionKey) {
  const access = await getAccess();
  if (!access) redirect("/login");
  const { user, role, staffRow, permissions } = access;

  if (role === "customer") redirect("/account");
  if (OWNER_ONLY_KEYS.includes(key) && role !== "owner") {
    await logSecurityEvent({
      type: "request.denied",
      severity: "warning",
      userId: user.id,
      path: `/action:${key}`,
      message: "owner-only permission denied",
    });
    redirect("/dashboard?denied=1");
  }
  if (!permissions.has(key)) {
    await logSecurityEvent({
      type: "request.denied",
      severity: "warning",
      userId: user.id,
      path: `/action:${key}`,
      message: "permission denied",
    });
    redirect("/dashboard?denied=1");
  }
  return { user, staff: staffRow, permissions: Array.from(permissions), role };
}

/** Owner-only operations: managing admins and wallet numbers. */
export async function requireOwner() {
  return requirePermission("admins.manage");
}

/** Page-level guard: ensures the visitor may open a dashboard section. */
export async function canAccess(permission?: PermissionKey) {
  const access = await getAccess();
  if (!access) return { allowed: false as const, access: null };
  const { user, role, staffRow, permissions } = access;
  const isPlatformOwner = role === "owner";
  const isStaff = role === "admin" || role === "moderator";
  const isCraftsman = role === "craftsman";
  if (role === "customer") return { allowed: false as const, access };
  if (!permission) return { allowed: true as const, access };
  if (isPlatformOwner) return { allowed: true as const, access };
  if (isStaff || isCraftsman) {
    if (!permissions.has(permission)) return { allowed: false as const, access };
    if (OWNER_ONLY_KEYS.includes(permission) && !isPlatformOwner) {
      return { allowed: false as const, access };
    }
    return { allowed: true as const, access };
  }
  return { allowed: false as const, access };
}

export function can(permissions: Set<string> | string[], key: string) {
  return Array.isArray(permissions) ? permissions.includes(key) : permissions.has(key);
}

export { hasPermission };
