/* إنشاء (أو استرجاع) حساب مالك المنصة.
 *
 *   node scripts/create-owner.mjs you@example.com "كلمة-السر" "اسم المالك"
 *     ← يطبع أمر SQL جاهزًا (بكلمة سر مشفّرة) تلصقه في Supabase › SQL Editor.
 *
 *   node scripts/create-owner.mjs you@example.com "كلمة-السر" "اسم المالك" --apply
 *     ← ينفّذه مباشرة على القاعدة في DATABASE_URL أو SUPABASE_DB_URL.
 *
 * إذا كان البريد مسجّلًا من قبل يتحول الحساب إلى مالك وتتغير كلمة سره.
 */
import { randomBytes, scryptSync } from "node:crypto";

const args = process.argv.slice(2);
const apply = args.includes("--apply");
const [emailArg, password, ...nameParts] = args.filter((arg) => arg !== "--apply");
const email = (emailArg ?? "").trim().toLowerCase();
const name = nameParts.join(" ").trim() || "مالك المنصة";

function fail(message) {
  console.error(`✗ ${message}`);
  console.error('الاستخدام: node scripts/create-owner.mjs you@example.com "كلمة-السر" "اسم المالك" [--apply]');
  process.exit(1);
}

if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) fail("اكتب بريدًا إلكترونيًا صحيحًا.");
if (!password || password.length < 8) fail("كلمة السر 8 أحرف على الأقل.");
if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) fail("كلمة السر لازم تحتوي حروفًا وأرقامًا.");
if (/^(12345678|password|hirfa1234)$/i.test(password)) fail("كلمة السر ضعيفة، اختر كلمة أقوى.");

// Same format as src/lib/auth.ts → hashPassword(): scrypt, 64-byte key, stored as `salt:hash`.
const salt = randomBytes(16).toString("hex");
const passwordHash = `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
const quote = (value) => `'${String(value).replace(/'/g, "''")}'`;

const sql = `insert into public.users (name, email, password_hash, role, status)
values (${quote(name)}, ${quote(email)}, ${quote(passwordHash)}, 'owner', 'active')
on conflict (email) do update
  set password_hash = excluded.password_hash, role = 'owner', status = 'active';`;

if (!apply) {
  console.log("-- الصق هذا في Supabase › SQL Editor ثم Run:\n");
  console.log(sql);
  console.log("\n-- للتحقق:\nselect id, name, email, role, status from public.users where role = 'owner';");
} else {
  try {
    await import("dotenv/config");
  } catch {
    /* dotenv is optional */
  }
  const url = process.env.SUPABASE_DB_URL ?? process.env.DATABASE_URL;
  if (!url) fail("ضع DATABASE_URL أو SUPABASE_DB_URL في البيئة أو ملف .env.");
  const { default: pg } = await import("pg");
  const needsSsl = /supabase\.(co|com|in)/i.test(url) || /sslmode=require/i.test(url);
  const client = new pg.Client({ connectionString: url, ssl: needsSsl ? { rejectUnauthorized: false } : undefined });
  await client.connect();
  await client.query(sql);
  await client.end();
  console.log(`✓ حساب المالك جاهز: ${email}`);
}
