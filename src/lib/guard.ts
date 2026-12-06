import { cache } from "react";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { craftsmen, staff, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import {
  DELEGABLE_WORKSPACE_KEYS,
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
  const rows = await db
    .select()
    .from(staff)
    .where(and(eq(staff.userId, userId), eq(staff.status, "active")))
    .limit(1);
  return rows[0] ?? null;
}

/**
 * Where does this account work?
 *  - platform:  the owner and the owner's team (admin screens)
 *  - workspace: a craftsman, or a member of that craftsman's team (acts on the craftsman's profile only)
 *  - customer:  no dashboard
 */
const loadWorkspace = cache(async (userId: number) => {
  const [account] = await db
    .select({ id: users.id, role: users.role })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!account) return null;

  const role = normalizeRole(account.role);
  const staffRow = await getStaffForUser(userId);
  const base = { role, staffRow, workspaceUserId: userId, isWorkspaceStaff: false };

  if (role === "customer") return { ...base, scope: "customer" as const };
  if (role === "craftsman") return { ...base, scope: "workspace" as const };
  if (role !== "owner" && staffRow && staffRow.ownerId !== userId) {
    const [owner] = await db
      .select({ role: users.role })
      .from(users)
      .where(eq(users.id, staffRow.ownerId))
      .limit(1);
    if (owner && normalizeRole(owner.role) === "craftsman") {
      return {
        ...base,
        scope: "workspace" as const,
        workspaceUserId: staffRow.ownerId,
        isWorkspaceStaff: true,
      };
    }
  }
  return { ...base, scope: "platform" as const };
});

/** The user id that owns the craftsman profile this account may act on. */
export async function workspaceUserIdFor(userId: number) {
  return (await loadWorkspace(userId))?.workspaceUserId ?? userId;
}

/** The craftsman profile this account may act on (own profile, or the team owner's). */
export async function workspaceCraftsmanId(userId: number) {
  const ownerId = await workspaceUserIdFor(userId);
  const [row] = await db
    .select({ id: craftsmen.id })
    .from(craftsmen)
    .where(eq(craftsmen.userId, ownerId))
    .limit(1);
  return row?.id ?? null;
}

/** Effective permissions + role for the current user (server-side only). */
export async function getAccess() {
  const user = await getCurrentUser();
  if (!user) return null;
  const workspace = await loadWorkspace(user.id);
  if (!workspace) return null;

  const resolved = resolvePermissions({
    role: workspace.role,
    staffPermissions: workspace.staffRow?.permissions ?? null,
  });
  // A craftsman's team member only ever holds the keys a craftsman may delegate.
  const permissions = new Set<PermissionKey>(
    workspace.isWorkspaceStaff
      ? resolved.filter((key) => DELEGABLE_WORKSPACE_KEYS.includes(key))
      : resolved,
  );

  return {
    user,
    role: workspace.role,
    staffRow: workspace.staffRow,
    permissions,
    scope: workspace.scope,
    workspaceUserId: workspace.workspaceUserId,
    isWorkspaceStaff: workspace.isWorkspaceStaff,
  };
}

/**
 * Guard used by every mutating action.
 * - OWNER: everything
 * - Platform team: only what the owner granted (server-side staff row)
 * - CRAFTSMAN / craftsman team: workspace keys only
 * - CUSTOMER: nothing from the dashboard surface
 */
export async function requirePermission(key: PermissionKey) {
  const access = await getAccess();
  if (!access) redirect("/login");
  const { user, role, staffRow, permissions } = access;

  if (role === "customer") redirect("/account");
  if (OWNER_ONLY_KEYS.includes(key) && staffRow?.ownerId !== user.id && role !== "owner") {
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
  return {
    user,
    staff: staffRow,
    permissions: Array.from(permissions),
    role,
    scope: access.scope,
    workspaceUserId: access.workspaceUserId,
  };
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
    if (OWNER_ONLY_KEYS.includes(permission) && staffRow?.ownerId !== user.id && !isPlatformOwner) {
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
