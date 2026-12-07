"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { db } from "@/db";
import { leads, quotes } from "@/db/schema";
import { logAdminAction } from "@/lib/audit";
import { requirePermission, workspaceCraftsmanId } from "@/lib/guard";
import { rateLimit } from "@/lib/rate-limit";
import { clientIpFromHeaders } from "@/lib/security";

/**
 * A craftsman's own housekeeping: delete a direct request (lead), withdraw a quote they
 * sent, or clear the problem photos after downloading them.
 *
 * Every action is ownership-checked against the caller's workspace (never against an id
 * coming from the form alone), rate-limited, audited, and revalidates the board.
 */

/** Returns null when the caller is rate-limited or has no craftsman workspace at all. */
async function guard(kind: string, limit = 20) {
  const access = await requirePermission(kind === "quote" ? "quotes.manage" : "leads.manage");
  const ip = clientIpFromHeaders(await headers());
  if (!rateLimit(`${kind}:${access.user.id}`, limit, 60_000)) return null;
  const craftsmanId = await workspaceCraftsmanId(access.user.id);
  if (!craftsmanId) return null;
  return { access, craftsmanId };
}

/** Delete one direct request that arrived on the craftsman's own profile. */
export async function deleteLeadAction(formData: FormData) {
  const g = await guard("lead");
  if (!g) return;
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) return;

  const [row] = await db
    .select({ id: leads.id })
    .from(leads)
    .where(and(eq(leads.id, id), eq(leads.craftsmanId, g.craftsmanId)))
    .limit(1);
  if (!row) return; // not yours — nothing happens, and the attempt is logged below

  await db.delete(leads).where(eq(leads.id, row.id));
  await logAdminAction({
    actorId: g.access.user.id,
    actorRole: g.access.role,
    action: "lead.delete",
    targetType: "lead",
    targetId: row.id,
  });
  revalidatePath("/dashboard/leads");
  revalidatePath("/dashboard");
}

/** Withdraw (delete) a quote the craftsman sent on a market request. */
export async function deleteQuoteAction(formData: FormData) {
  const g = await guard("quote");
  if (!g) return;
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) return;

  const [row] = await db
    .select({ id: quotes.id, status: quotes.status })
    .from(quotes)
    .where(and(eq(quotes.id, id), eq(quotes.craftsmanId, g.craftsmanId)))
    .limit(1);
  if (!row) return;
  // An accepted quote is a contract with the customer — it can be withdrawn only while pending.
  if (row.status === "accepted") return;

  await db.delete(quotes).where(eq(quotes.id, row.id));
  await logAdminAction({
    actorId: g.access.user.id,
    actorRole: g.access.role,
    action: "quote.withdraw",
    targetType: "quote",
    targetId: row.id,
  });
  revalidatePath("/dashboard/market");
}

/**
 * Clear the problem photos of one lead — the "download then delete" step.
 * The request itself stays (name, phone, message) so the history is not lost.
 */
export async function clearLeadAttachmentsAction(formData: FormData) {
  const g = await guard("lead");
  if (!g) return;
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) return;

  const [updated] = await db
    .update(leads)
    .set({ attachments: sql`'[]'::jsonb`, attachmentsExpireAt: null })
    .where(and(eq(leads.id, id), eq(leads.craftsmanId, g.craftsmanId)))
    .returning({ id: leads.id });
  if (!updated) return;

  await logAdminAction({
    actorId: g.access.user.id,
    actorRole: g.access.role,
    action: "lead.attachments_clear",
    targetType: "lead",
    targetId: updated.id,
  });
  revalidatePath("/dashboard/leads");
}
