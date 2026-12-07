import { NextResponse } from "next/server";
import { purgeExpiredAttachments, purgeOldNotifications, purgeSecurityEphemera } from "@/lib/maintenance";
import { getSettings } from "@/lib/settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Space-saving cron: clears expired problem-photo references from the DB and
 * removes expired objects from Supabase Storage. Protect with CRON_SECRET.
 * Schedule via Supabase pg_cron + pg_net, or any external cron:
 *   GET /api/cron/cleanup?secret=<CRON_SECRET>
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const url = new URL(request.url);
  if (!secret || url.searchParams.get("secret") !== secret) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const purged = await purgeExpiredAttachments(true);
  const maintenance = await purgeSecurityEphemera();
  const expiredNotifications = await purgeOldNotifications(true);
  const { purgeDiscountCodes } = await import("@/lib/market");
  const removedCodes = await purgeDiscountCodes();

  let storageRemoved = 0;
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (supabaseUrl && serviceKey) {
    const settings = await getSettings();
    const cutoff = Date.now() - Math.max(1, settings.attachmentTtlDays) * 86_400_000;
    try {
      const list = await fetch(`${supabaseUrl}/storage/v1/object/list/hirfa-media`, {
        method: "POST",
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prefix: "uploads",
          limit: 1000,
          sortBy: { column: "created_at", order: "asc" },
        }),
      });
      if (list.ok) {
        const objects = (await list.json()) as Array<{ name: string; created_at: string }>;
        const expired = objects
          .filter((o) => new Date(o.created_at).getTime() < cutoff)
          .map((o) => `uploads/${o.name}`);
        if (expired.length) {
          const del = await fetch(`${supabaseUrl}/storage/v1/object/hirfa-media`, {
            method: "DELETE",
            headers: {
              apikey: serviceKey,
              Authorization: `Bearer ${serviceKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ prefixes: expired }),
          });
          if (del.ok) storageRemoved = expired.length;
        }
      }
    } catch {
      /* storage cleanup best-effort */
    }
  }

  return NextResponse.json({ ok: true, purged, storageRemoved, maintenance, expiredNotifications, removedCodes });
}
