import { notifyPlatformTeam } from "@/lib/notify";
import { headers } from "next/headers";
import { desc, gte, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, notifications, securityEvents, users } from "@/db/schema";
import { clientIpFromHeaders } from "@/lib/security";

export type SecurityEventType =
  | "auth.failed"
  | "auth.locked"
  | "auth.success"
  | "ratelimit"
  | "request.denied"
  | "upload.rejected"
  | "api.error"
  | "db.slow"
  | "admin.action"
  | "payment.submitted"
  | "payment.review"
  | "password.reset";

type Severity = "info" | "warning" | "critical";



async function currentIp() {
  try {
    return clientIpFromHeaders(await headers());
  } catch {
    return "system";
  }
}

/** Login events (auth.*) in the security journal are wiped once they reach 100. */
const LOGIN_EVENTS_LIMIT = 100;
const LOGIN_EVENT_TYPES = ["auth.failed", "auth.locked", "auth.success"];
async function pruneLoginEvents() {
  const { rows } = await db.execute<{ n: number }>(
    sql`select count(*)::int as n from (select 1 from ${securityEvents} where ${inArray(securityEvents.type, LOGIN_EVENT_TYPES)} limit ${LOGIN_EVENTS_LIMIT}) t`,
  );
  if ((rows[0]?.n ?? 0) >= LOGIN_EVENTS_LIMIT)
    await db.delete(securityEvents).where(inArray(securityEvents.type, LOGIN_EVENT_TYPES));
}

/** Fire-and-forget security journal. Logging must never break a request. */
export async function logSecurityEvent(input: {
  type: SecurityEventType;
  severity?: Severity;
  userId?: number | null;
  path?: string;
  message?: string;
  meta?: Record<string, unknown>;
  ip?: string;
}) {
  try {
    const ip = input.ip ?? (await currentIp());
    await db.insert(securityEvents).values({
      type: input.type,
      severity: input.severity ?? "info",
      userId: input.userId ?? null,
      ip: ip.slice(0, 60),
      path: (input.path ?? "").slice(0, 250),
      message: (input.message ?? "").slice(0, 500),
      meta: input.meta ?? {},
    });
    if (input.type.startsWith("auth.")) await pruneLoginEvents();
    if(input.severity === "critical" || ["auth.locked","payment.submitted","password.reset"].includes(input.type)){
      const pay=input.type==="payment.submitted";
      await notifyPlatformTeam({permission:pay?"payments.manage":"security.view",type:"system",title:pay?"طلب دفع جديد للمراجعة":"تحديث أمني على المنصة",body:pay?"تم استلام طلب دفع، راجع تفاصيله من لوحة الإدارة.":"راجع سجل الأمان لمتابعة الحدث.",link:pay?"/dashboard/payments":"/dashboard/security"});
    }
  } catch {
    /* never throw from the logger */
  }
}

/** Administrative actions always leave a durable trail. */
export async function logAdminAction(input: {
  actorId: number;
  actorRole: string;
  action: string;
  targetType?: string;
  targetId?: string | number;
  meta?: Record<string, unknown>;
}) {
  try {
    const ip = await currentIp();
    await db.insert(auditLogs).values({
      actorId: input.actorId,
      actorRole: input.actorRole,
      action: input.action.slice(0, 120),
      targetType: (input.targetType ?? "").slice(0, 60),
      targetId: String(input.targetId ?? "").slice(0, 60),
      meta: input.meta ?? {},
      ip: ip.slice(0, 60),
    });
    await notifyPlatformTeam({type:"system",title:"تحديث إداري جديد",body:input.action.slice(0,120),link:"/dashboard/security"});
    await logSecurityEvent({
      type: "admin.action",
      severity: "info",
      userId: input.actorId,
      message: input.action,
      meta: { targetType: input.targetType, targetId: input.targetId, ...(input.meta ?? {}) },
      ip,
    });
  } catch {
    /* ignore */
  }
}

export async function getSecurityEvents(limit = 50, minSeverity: Severity | "all" = "all") {
  const safeLimit = Math.min(Math.max(limit, 1), 100);
  const base = db.select().from(securityEvents);
  if (minSeverity === "all") {
    return base.orderBy(desc(securityEvents.createdAt)).limit(safeLimit);
  }
  const rank = { info: 0, warning: 1, critical: 2 } as const;
  const min = rank[minSeverity];
  return base
    .where(
      sql`case ${securityEvents.severity} when 'critical' then 2 when 'warning' then 1 else 0 end >= ${min}`,
    )
    .orderBy(desc(securityEvents.createdAt))
    .limit(safeLimit);
}

export async function getAuditLogs(limit = 50) {
  return db
    .select({
      log: auditLogs,
      actorName: users.name,
    })
    .from(auditLogs)
    .leftJoin(users, sql`${users.id} = ${auditLogs.actorId}`)
    .orderBy(desc(auditLogs.createdAt))
    .limit(Math.min(Math.max(limit, 1), 100));
}

export async function securityOverview() {
  const dayAgo = new Date(Date.now() - 24 * 60 * 60_000);
  const [counts] = await db
    .select({
      failedLogins: sql<number>`count(*) filter (where ${securityEvents.type} = 'auth.failed')::int`,
      denied: sql<number>`count(*) filter (where ${securityEvents.type} = 'request.denied')::int`,
      rejectedUploads: sql<number>`count(*) filter (where ${securityEvents.type} = 'upload.rejected')::int`,
      apiErrors: sql<number>`count(*) filter (where ${securityEvents.type} = 'api.error')::int`,
      critical: sql<number>`count(*) filter (where ${securityEvents.severity} = 'critical')::int`,
      total: sql<number>`count(*)::int`,
    })
    .from(securityEvents)
    .where(gte(securityEvents.createdAt, dayAgo));
  return counts ?? {
    failedLogins: 0,
    denied: 0,
    rejectedUploads: 0,
    apiErrors: 0,
    critical: 0,
    total: 0,
  };
}
