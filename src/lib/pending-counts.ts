import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  craftsmen,
  leads,
  payments,
  reports,
  reviews,
  serviceRequests,
  verificationRequests,
} from "@/db/schema";
import type { PermissionKey } from "@/lib/permissions";

export type PendingCounts = Record<string, number>;

/**
 * Sidebar badges: how many items are waiting on each board the viewer may actually open.
 *
 * Rules that keep this cheap and honest:
 *  - one bounded `count(*)` per board, all fired in parallel, each index-backed;
 *  - a board is only counted when the viewer holds its permission (no wasted queries and
 *    no leaking "there are 7 pending payments" to somebody who cannot see payments);
 *  - failures degrade to 0 — a badge must never break the dashboard.
 */
export async function pendingCountsFor(
  granted: Set<PermissionKey>,
  opts: { scope: "workspace" | "platform" | "customer"; craftsmanId: number | null },
): Promise<PendingCounts> {
  const out: PendingCounts = {};
  if (opts.scope === "customer") return out;

  const one = async (
    key: string,
    run: () => Promise<Array<{ n: number }>>,
  ) => {
    try {
      const rows = await run();
      out[key] = rows[0]?.n ?? 0;
    } catch {
      out[key] = 0;
    }
  };

  const tasks: Array<Promise<void>> = [];

  if (opts.scope === "workspace" && opts.craftsmanId) {
    tasks.push(
      one("leads", () =>
        db
          .select({ n: sql<number>`count(*)::int` })
          .from(leads)
          .where(and(eq(leads.craftsmanId, opts.craftsmanId as number), eq(leads.status, "new"))),
      ),
    );
  }
  if (granted.has("accounts.activate")) {
    tasks.push(
      one("activations", () =>
        db
          .select({ n: sql<number>`count(*)::int` })
          .from(craftsmen)
          .where(eq(craftsmen.status, "pending")),
      ),
    );
  }
  if (granted.has("verifications.manage")) {
    tasks.push(
      one("verifications", () =>
        db
          .select({ n: sql<number>`count(*)::int` })
          .from(verificationRequests)
          .where(eq(verificationRequests.status, "pending")),
      ),
    );
  }
  if (granted.has("payments.manage")) {
    tasks.push(
      one("payments", () =>
        db.select({ n: sql<number>`count(*)::int` }).from(payments).where(eq(payments.status, "pending")),
      ),
    );
  }
  if (granted.has("reports.manage")) {
    tasks.push(
      one("reports", () =>
        db.select({ n: sql<number>`count(*)::int` }).from(reports).where(eq(reports.status, "open")),
      ),
    );
  }
  if (granted.has("requests.manage")) {
    tasks.push(
      one("requests", () =>
        db
          .select({ n: sql<number>`count(*)::int` })
          .from(serviceRequests)
          .where(eq(serviceRequests.status, "open")),
      ),
    );
  }
  if (granted.has("reviews.moderate")) {
    tasks.push(
      one("reviews", () =>
        db.select({ n: sql<number>`count(*)::int` }).from(reviews).where(eq(reviews.status, "pending")),
      ),
    );
  }

  await Promise.all(tasks);
  return out;
}

/** Compact badge label: 1, 2, 3 … and 99+ beyond that. */
export function badgeLabel(value: number | undefined): string {
  const n = Math.max(0, Math.floor(value ?? 0));
  if (!n) return "";
  // Arabic-Indic numerals, as the owner asked: ١، ٢، ٣ …
  return n > 99 ? "٩٩+" : n.toLocaleString("ar-EG");
}
