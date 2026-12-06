// Builds supabase/full-setup.sql from the real Drizzle schema (idempotent, upgrades old DBs).
import fs from "node:fs/promises";
import { execFileSync } from "node:child_process";
const ddl = execFileSync("npx", ["--no-install", "drizzle-kit", "export", "--dialect", "postgresql", "--schema", "./src/db/schema.ts"], { encoding: "utf8" });
const tables = [...ddl.matchAll(/CREATE TABLE "(\w+)" \(\n([\s\S]*?)\n\);/g)];
if (tables.length < 20) throw new Error("Incomplete Drizzle export");
const safe = (label, st) => `DO $s$ BEGIN\n  EXECUTE $q$${st}$q$;\nEXCEPTION WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;\n  WHEN others THEN RAISE NOTICE 'skipped ${label}: %', SQLERRM;\nEND $s$;`;
const out = [`-- ============================================================================
-- حِرفتي | الإعداد الكامل لقاعدة Supabase  (herfatyspace.vercel.app)
-- شغّل الملف كاملاً في Supabase › SQL Editor. آمن لإعادة التشغيل في أي وقت:
--  • ينشئ الجداول الناقصة • يضيف أي عمود ناقص في قاعدة قديمة (سبب "حدث خطأ مؤقت")
--  • العلاقات والفهارس • حذف بيانات العرض القديمة • قفل الجداول عن anon/authenticated
-- بعده شغّل supabase/create-owner.sql مرة واحدة لإنشاء المالك.
-- مولّد تلقائياً: node scripts/build-full-setup.mjs
-- ============================================================================
SET statement_timeout = 0;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
`, "-- 1) Tables"];
for (const [, n, body] of tables) out.push(`CREATE TABLE IF NOT EXISTS public."${n}" (\n${body}\n);`);
out.push("\n-- 2) Upgrade older databases: add every missing column");
const cons = [];
for (const [, n, body] of tables) for (let line of body.split("\n")) {
  line = line.trim().replace(/,$/, "");
  if (line.startsWith("CONSTRAINT")) { cons.push([n, line]); continue; }
  const m = line.match(/^"(\w+)" (.+)$/); if (!m) continue;
  let [, col, def] = m;
  if (/\bserial\b/i.test(def) || /PRIMARY KEY/.test(def)) continue;
  if (/NOT NULL/.test(def) && !/DEFAULT/.test(def)) def = def.replace(/\s*NOT NULL/, "");
  out.push(`ALTER TABLE public."${n}" ADD COLUMN IF NOT EXISTS "${col}" ${def};`);
}
out.push("\n-- 3) Unique / composite constraints (skipped with a notice if old data conflicts)");
for (const [t, line] of cons) out.push(safe(line.match(/CONSTRAINT "(\w+)"/)?.[1] ?? "constraint", `ALTER TABLE public."${t}" ADD ${line}`));
out.push("\n-- 4) Foreign keys and indexes");
for (const stmt of ddl.slice(ddl.indexOf("ALTER TABLE ")).split(/;\s*(?:--> statement-breakpoint)?\s*\n/)) {
  const s = stmt.trim().replace(/;$/, ""); if (!s) continue;
  const fk = s.match(/^ALTER TABLE "(\w+)" ADD CONSTRAINT "(\w+)" (.+)$/s);
  if (fk) { out.push(safe(fk[2], `ALTER TABLE public."${fk[1]}" ADD CONSTRAINT "${fk[2]}" ${fk[3].replace(/REFERENCES "public"\./g, "REFERENCES public.")}`)); continue; }
  const ix = s.match(/^CREATE (UNIQUE )?INDEX "([^"]+)" ON "([^"]+)" (.+)$/s);
  if (ix) out.push(safe(ix[2], `CREATE ${ix[1] || ""}INDEX IF NOT EXISTS "${ix[2]}" ON public."${ix[3]}" ${ix[4]}`));
}
out.push("\n-- 5) Remove legacy demo / fixture rows (exact signatures only)");
out.push((await fs.readFile("supabase/remove-demo.sql", "utf8")).trim());
const names = tables.map(([, n]) => `'${n}'`).join(", ");
out.push(`\n-- 6) Lock every table: server-side sessions only, no anon/authenticated access
DO $protect$
DECLARE t text; client_role text; seq text;
BEGIN
  FOREACH t IN ARRAY ARRAY[${names}] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC', t);
    seq := NULL;
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name=t AND column_name='id') THEN
      seq := pg_get_serial_sequence(format('public.%I', t), 'id');
    END IF;
    IF seq IS NOT NULL THEN EXECUTE format('REVOKE ALL ON SEQUENCE %s FROM PUBLIC', seq); END IF;
    FOREACH client_role IN ARRAY ARRAY['anon','authenticated'] LOOP
      IF EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname=client_role) THEN
        EXECUTE format('REVOKE ALL ON TABLE public.%I FROM %I', t, client_role);
        IF seq IS NOT NULL THEN EXECUTE format('REVOKE ALL ON SEQUENCE %s FROM %I', seq, client_role); END IF;
      END IF;
    END LOOP;
  END LOOP;
END $protect$;

-- 7) Verify: should return ${tables.length}
SELECT count(*) AS hirfati_tables FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN (${names});
`);
await fs.writeFile("supabase/full-setup.sql", out.join("\n") + "\n");
console.log(`supabase/full-setup.sql: ${tables.length} tables, ${cons.length} constraints`);
