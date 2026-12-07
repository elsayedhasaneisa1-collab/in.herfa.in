import { cache } from "react";
import { redirect } from "next/navigation";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { users, staff, craftsmen } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { logSecurityEvent } from "@/lib/audit";
import { registerTamper } from "@/lib/tamper";
import {
  DELEGABLE_WORKSPACE_KEYS,
  OWNER_ONLY_KEYS,
  PLATFORM_ONLY_KEYS,
  hasPermission,
  normalizeRole,
  resolvePermissions,
  type PermissionKey,
} from "@/lib/permissions";
export const PLATFORM_KEYS = PLATFORM_ONLY_KEYS;
const membership = cache(async (userId: number) => {
  const [m] = await db
    .select({ member: staff, parentRole: users.role })
    .from(staff)
    .innerJoin(users, eq(users.id, staff.ownerId))
    .where(
      and(
        eq(staff.userId, userId),
        eq(staff.status, "active"),
        eq(users.status, "active"),
        inArray(users.role, ["owner", "craftsman"]),
      ),
    )
    .limit(1);
  return m ?? null;
});
export async function getStaffForUser(id: number) {
  return (await membership(id))?.member ?? null;
}
/** Legacy workshop members and code-based platform reviewers never share a scope. */
export const getAccess = cache(async () => {
  const user = await getCurrentUser();
  if (!user) return null;
  const role = normalizeRole(user.role);
  const m =
    role === "admin" || role === "moderator" ? await membership(user.id) : null;
  const isWorkspaceStaff = !!m && m.parentRole === "craftsman";
  const scope =
    role === "customer"
      ? ("customer" as const)
      : role === "craftsman" || isWorkspaceStaff
        ? ("workspace" as const)
        : ("platform" as const);
  const workspaceUserId = isWorkspaceStaff ? m!.member.ownerId : user.id;
  const resolved = resolvePermissions({
    role,
    staffPermissions: m?.member.permissions,
  });
  const permissions = new Set<PermissionKey>(
    isWorkspaceStaff
      ? resolved.filter((k) => DELEGABLE_WORKSPACE_KEYS.includes(k))
      : resolved,
  );
  // A workspace whose craftsman profile is not active (pending review, rejected, suspended)
  // has no permissions BY DESIGN — its denials are expected, never tampering strikes.
  let inactiveWorkspace = false;
  if (scope === "workspace") {
    const [p] = await db
      .select({ status: craftsmen.status })
      .from(craftsmen)
      .where(eq(craftsmen.userId, workspaceUserId))
      .limit(1);
    if (p?.status !== "active") {
      permissions.clear();
      inactiveWorkspace = true;
    }
  }
  return {
    user,
    role,
    staffRow: m?.member ?? null,
    permissions,
    scope,
    workspaceUserId,
    isWorkspaceStaff,
    inactiveWorkspace,
  };
});
export async function workspaceUserIdFor(userId: number) {
  const a = await getAccess();
  return a?.user.id === userId && a.scope === "workspace"
    ? a.workspaceUserId
    : -1;
}
export async function workspaceCraftsmanId(userId: number) {
  const id = await workspaceUserIdFor(userId);
  if (id < 1) return null;
  const [p] = await db
    .select({ id: craftsmen.id })
    .from(craftsmen)
    .where(eq(craftsmen.userId, id))
    .limit(1);
  return p?.id ?? null;
}
export async function requirePermission(key: PermissionKey) {
  const a = await getAccess();
  if (!a) redirect("/login");
  if (a.scope === "customer") {
    // a customer can only reach a staff / craftsman / owner action by forging the request
    await registerTamper({
      kind: "action.denied",
      path: `/action:${key}`,
      userId: a.user.id,
      role: a.user.role,
      detail: "customer account invoked a restricted action",
    });
    redirect("/account");
  }
  if (
    !a.permissions.has(key) ||
    (OWNER_ONLY_KEYS.includes(key) && a.role !== "owner")
  ) {
    // logged + counted as a tampering strike (two strikes suspend, owner is notified)
    if (!a.inactiveWorkspace) await registerTamper({
      kind: "action.denied",
      path: `/action:${key}`,
      userId: a.user.id,
      role: a.user.role,
      detail: "permission denied",
    });
    redirect("/dashboard?denied=1");
  }
  return {
    user: a.user,
    role: a.role,
    scope: a.scope,
    workspaceUserId: a.workspaceUserId,
    staff: a.staffRow,
    permissions: [...a.permissions],
  };
}
export async function requireOwner() {
  return requirePermission("admins.manage");
}
export async function requireTeamManager() {
  const a = await requirePermission("team.manage");
  if (a.role !== "owner" && a.role !== "craftsman")
    redirect("/dashboard?denied=1");
  return a;
}
export async function canAccess(permission?: PermissionKey) {
  const access = await getAccess();
  return {
    allowed:
      !!access &&
      access.scope !== "customer" &&
      (!permission ||
        (access.permissions.has(permission) &&
          (!OWNER_ONLY_KEYS.includes(permission) || access.role === "owner"))),
    access,
  };
}
export function can(grants: Set<string> | string[], key: string) {
  return Array.isArray(grants) ? grants.includes(key) : grants.has(key);
}
export { hasPermission };
