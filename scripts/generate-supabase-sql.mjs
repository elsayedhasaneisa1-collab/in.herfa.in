/* يبني supabase/schema.sql من مخطط Drizzle (src/db/schema.ts).
 * الناتج SQL عادي يعمل في محرر Supabase مباشرة (بدون أوامر psql مثل \restrict أو COPY)،
 * وآمن للتكرار: ينشئ الجداول الناقصة، يضيف الأعمدة الناقصة للجداول القديمة، ثم العلاقات والفهارس.
 *
 * التشغيل: node scripts/generate-supabase-sql.mjs
 */
import { execSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const raw = execSync("npx drizzle-kit export", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
const statements = raw
  .replace(/-->\s*statement-breakpoint/g, "")
  .split(/;[ \t]*(?:\r?\n|$)/)
  .map((statement) => statement.trim())
  .filter(Boolean);

const tables = [];
const columns = [];
const foreignKeys = [];
const indexes = [];
const other = [];

for (const statement of statements) {
  const table = /^CREATE TABLE "([^"]+)" \(([\s\S]*)\)$/.exec(statement);
  if (table) {
    const [, name, body] = table;
    tables.push(statement.replace(/^CREATE TABLE "/, 'CREATE TABLE IF NOT EXISTS "') + ";");
    for (const line of body.split("\n")) {
      const column = /^\s*"([^"]+)"\s+(.+?),?\s*$/.exec(line);
      if (!column || /PRIMARY KEY/.test(column[2])) continue;
      // A required column without a default cannot be added to a table that already has rows.
      const definition = /DEFAULT/.test(column[2]) ? column[2] : column[2].replace(/\s+NOT NULL/, "");
      columns.push(`ALTER TABLE "${name}" ADD COLUMN IF NOT EXISTS "${column[1]}" ${definition};`);
    }
    continue;
  }
  const constraint = /^ALTER TABLE "[^"]+" ADD CONSTRAINT "([^"]+)"/.exec(statement);
  if (constraint) {
    foreignKeys.push(
      `DO $$ BEGIN\n  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = '${constraint[1]}') THEN\n    ${statement};\n  END IF;\nEND $$;`,
    );
    continue;
  }
  if (/^CREATE (UNIQUE )?INDEX "/.test(statement)) {
    indexes.push(statement.replace(/^CREATE (UNIQUE )?INDEX "/, 'CREATE $1INDEX IF NOT EXISTS "') + ";");
    continue;
  }
  other.push(statement + ";");
}

const sql = `-- ===========================================================
-- حِرفتي — مخطط قاعدة البيانات (Supabase / PostgreSQL)
-- الصقه كما هو في: Supabase › SQL Editor › New query ثم Run.
-- آمن للتكرار: يصلح لقاعدة جديدة ولترقية قاعدة قائمة بدون حذف أي بيانات.
-- ملف مولَّد — لا تعدّله يدويًا: node scripts/generate-supabase-sql.mjs
-- ===========================================================

BEGIN;

-- 1) الجداول (${tables.length})
${tables.join("\n\n")}

-- 2) أعمدة ناقصة في الجداول القديمة
${columns.join("\n")}

-- 3) العلاقات
${foreignKeys.join("\n")}

-- 4) الفهارس
${indexes.join("\n")}
${other.length ? "\n-- 5) أخرى\n" + other.join("\n") + "\n" : ""}
-- مساحة تخزين الصور العامة (تُنفَّذ على Supabase فقط)
DO $$ BEGIN
  IF to_regclass('storage.buckets') IS NOT NULL THEN
    EXECUTE 'insert into storage.buckets (id, name, public) values (''hirfa-media'', ''hirfa-media'', true) on conflict (id) do nothing';
    EXECUTE 'drop policy if exists "hirfa media public read" on storage.objects';
    EXECUTE 'create policy "hirfa media public read" on storage.objects for select using (bucket_id = ''hirfa-media'')';
  END IF;
END $$;

COMMIT;
`;

writeFileSync("supabase/schema.sql", sql);
console.log(`supabase/schema.sql: ${tables.length} tables, ${columns.length} columns, ${foreignKeys.length} relations, ${indexes.length} indexes`);
