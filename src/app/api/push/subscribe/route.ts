import { getCurrentUser, currentSessionToken } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { isSameOrigin, clientIpFromHeaders } from "@/lib/security";
import {
  getVapid,
  isAllowedPushEndpoint,
  removeSubscription,
  saveSubscription,
  validPushKeys,
} from "@/lib/push";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "private, no-store" };
const json = (data: unknown, status = 200) => Response.json(data, { status, headers: NO_STORE });

async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  const len = Number(request.headers.get("content-length") ?? 0);
  if (len > 4096) return null;
  try {
    const text = await request.text();
    if (text.length > 4096) return null;
    const data = JSON.parse(text);
    return data && typeof data === "object" ? (data as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Register (or refresh) this browser's push endpoint for the signed-in user. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return json({ error: "forbidden" }, 403);
  const user = await getCurrentUser();
  if (!user) return json({ error: "unauthorized" }, 401);
  const ip = clientIpFromHeaders(request.headers);
  if (!rateLimit(`push-sub:${user.id}`, 12, 10 * 60_000) || !rateLimit(`push-sub-ip:${ip}`, 30, 10 * 60_000))
    return json({ error: "rate_limited" }, 429);

  const body = await readBody(request);
  const endpoint = typeof body?.endpoint === "string" ? body.endpoint : "";
  const keys = (body?.keys ?? {}) as { p256dh?: unknown; auth?: unknown };
  if (!isAllowedPushEndpoint(endpoint) || !validPushKeys(keys.p256dh, keys.auth))
    return json({ error: "invalid_subscription" }, 400);
  if (!(await getVapid())) return json({ error: "push_unavailable" }, 503);

  const token = await currentSessionToken();
  try {
    await saveSubscription({
      userId: user.id,
      sessionId: token || null,
      endpoint,
      p256dh: keys.p256dh,
      auth: String(keys.auth),
      userAgent: request.headers.get("user-agent") ?? "",
    });
  } catch {
    return json({ error: "unavailable" }, 503);
  }
  return json({ ok: true });
}

/** Remove this browser's endpoint (only if it belongs to the signed-in user). */
export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) return json({ error: "forbidden" }, 403);
  const user = await getCurrentUser();
  if (!user) return json({ error: "unauthorized" }, 401);
  if (!rateLimit(`push-unsub:${user.id}`, 20, 10 * 60_000)) return json({ error: "rate_limited" }, 429);
  const body = await readBody(request);
  const endpoint = typeof body?.endpoint === "string" ? body.endpoint : "";
  if (!endpoint || endpoint.length > 1024) return json({ error: "invalid_subscription" }, 400);
  try {
    await removeSubscription(user.id, endpoint);
  } catch {
    return json({ error: "unavailable" }, 503);
  }
  return json({ ok: true });
}
