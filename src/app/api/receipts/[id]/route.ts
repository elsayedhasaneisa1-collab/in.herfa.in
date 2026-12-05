import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { payments } from "@/db/schema";
import { getAccess } from "@/lib/guard";
import { logSecurityEvent } from "@/lib/audit";
import { signedReceiptUrl } from "@/lib/payments";
import { isSameOrigin } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Owner/admin-only receipt viewer. Receipts are financial evidence, so they are
 * never served from /public and are never included in any client payload.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "غير متاح" }, { status: 403 });

  const access = await getAccess();
  const allowed =
    access &&
    (access.permissions.has("payments.manage") || access.permissions.has("security.view"));
  if (!allowed) {
    await logSecurityEvent({
      type: "request.denied",
      severity: "warning",
      userId: access?.user.id ?? null,
      path: "/api/receipts",
      message: "unauthorized receipt access",
    });
    return NextResponse.json({ error: "غير متاح" }, { status: 403 });
  }

  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "غير متاح" }, { status: 404 });

  const [row] = await db
    .select({ receipt: payments.receiptImage })
    .from(payments)
    .where(eq(payments.id, id))
    .limit(1);
  if (!row?.receipt) return NextResponse.json({ error: "غير متاح" }, { status: 404 });

  if (row.receipt.startsWith("storage:")) {
    const signed = await signedReceiptUrl(row.receipt);
    if (!signed) return NextResponse.json({ error: "غير متاح" }, { status: 404 });
    return NextResponse.redirect(signed);
  }

  const match = /^data:image\/(jpeg|png|webp);base64,(.+)$/.exec(row.receipt);
  if (!match) return NextResponse.json({ error: "غير متاح" }, { status: 404 });

  return new NextResponse(new Uint8Array(Buffer.from(match[2], "base64")), {
    headers: {
      "Content-Type": `image/${match[1]}`,
      "Cache-Control": "private, no-store",
      "Content-Disposition": `inline; filename="receipt-${id}.${match[1]}"`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
