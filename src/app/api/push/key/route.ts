import { getCurrentUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { getVapid } from "@/lib/push";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Public VAPID key for signed-in users (the private key never leaves the server). */
export async function GET() {
  const headers = { "Cache-Control": "private, no-store" };
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401, headers });
  if (!rateLimit(`push-key:${user.id}`, 30, 10 * 60_000))
    return Response.json({ error: "rate_limited" }, { status: 429, headers });
  const vapid = await getVapid();
  if (!vapid) return Response.json({ enabled: false }, { headers });
  return Response.json({ enabled: true, publicKey: vapid.publicKey }, { headers });
}
