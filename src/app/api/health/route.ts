import { db, dbConfigured } from "@/db";
import { sql } from "drizzle-orm";
import { loadSnapshot } from "@/lib/load";

export const dynamic = "force-dynamic";

/**
 * Health + setup diagnosis (no secrets are ever returned).
 * status: ok | missing_database_url | connection_failed | schema_missing | owner_missing
 */
export async function GET() {
  if (!dbConfigured) {
    return Response.json(
      {
        ok: false,
        status: "missing_database_url",
        fix: "أضف DATABASE_URL في Vercel › Settings › Environment Variables (رابط Transaction pooler من Supabase على المنفذ 6543) ثم Redeploy.",
      },
      { status: 503 },
    );
  }
  try {
    await db.execute(sql`select 1`);
  } catch (error) {
    const code = (error as { code?: string })?.code ?? "";
    return Response.json(
      {
        ok: false,
        status: "connection_failed",
        code,
        fix: "تعذّر الاتصال بقاعدة Supabase. استخدم رابط Transaction pooler (المنفذ 6543) وتأكد من كلمة مرور قاعدة البيانات في الرابط.",
      },
      { status: 503 },
    );
  }
  try {
    const result = await db.execute(
      sql`select count(*)::int as n from information_schema.tables where table_schema = 'public' and table_name in ('users','craftsmen','sessions','site_settings','gallery','reviews')`,
    );
    const n = Number((result.rows?.[0] as { n?: number } | undefined)?.n ?? 0);
    if (n < 6) {
      return Response.json(
        {
          ok: false,
          status: "schema_missing",
          fix: "الجداول غير موجودة. شغّل supabase/full-setup.sql كاملاً في Supabase › SQL Editor.",
        },
        { status: 503 },
      );
    }
    const owner = await db.execute(sql`select count(*)::int as n from public.users where role = 'owner'`);
    const owners = Number((owner.rows?.[0] as { n?: number } | undefined)?.n ?? 0);
    return Response.json({
      ok: true,
      status: owners > 0 ? "ok" : "owner_missing",
      load: loadSnapshot(),
      ...(owners > 0 ? {} : { fix: "شغّل supabase/create-owner.sql بعد كتابة بريدك في آخر سطر." }),
    });
  } catch {
    return Response.json({ ok: false, status: "schema_missing" }, { status: 503 });
  }
}
