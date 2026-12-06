// Acceptance test: disposable local databases only. Never touches production accounts.
import "dotenv/config";
import { randomBytes } from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs/promises";
import assert from "node:assert/strict";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { sql } from "drizzle-orm";
import { compareSync } from "bcryptjs";
const original = new URL(process.env.DATABASE_URL || "");
if (!["localhost", "127.0.0.1", "[::1]"].includes(original.hostname))
  throw Error("Refusing to run acceptance fixtures against a remote server.");
const adminPool = new Pool({ connectionString: original.href, max: 1 });
const admin = drizzle(adminPool);
const schema = await fs.readFile("supabase/schema.sql", "utf8"),
  cleanup = await fs.readFile("supabase/remove-demo.sql", "utf8"),
  owner = await fs.readFile("supabase/create-owner.sql", "utf8");
const dbName = "hirfati_check_" + randomBytes(6).toString("hex");
const target = new URL(original);
target.pathname = "/" + dbName;
const pool = new Pool({ connectionString: target.href, max: 1 });
const db = drizzle(pool);
const run = (s) => db.execute(sql.raw(s));
const read = async (s) => (await run(s)).rows;
const pass = (s) => console.log("PASS:", s);
let created = false;
try {
  await admin.execute(sql.raw(`CREATE DATABASE "${dbName}"`));
  created = true;
  if (process.argv.includes("--legacy")) {
    // Replay the exact upstream DDL and COPY fixtures without ever adding them to the release.
    const legacy = execFileSync(
      "git",
      ["show", "61f01b2:supabase/schema.sql"],
      { encoding: "utf8" },
    ).split("-- Public media bucket")[0];
    const fixtures = execFileSync(
      "git",
      ["show", "61f01b2:supabase/seed.sql"],
      { encoding: "utf8" },
    );
    execFileSync("psql", ["-X", "-q", "-v", "ON_ERROR_STOP=1", "-d", dbName], {
      input: legacy + "\n" + fixtures,
      env: {
        ...process.env,
        PGHOST: target.hostname,
        PGPORT: target.port || "5432",
        PGUSER: decodeURIComponent(target.username),
        PGPASSWORD: decodeURIComponent(target.password),
      },
      stdio: ["pipe", "pipe", "pipe"],
    });
    assert.equal(
      (await read("SELECT count(*)::int AS n FROM public.craftsmen"))[0].n,
      10,
    );
    pass("Loaded the original ten legacy profiles into an isolated database");
  }
  await run(schema);
  await run(schema);
  assert.equal(
    (
      await read(
        "SELECT count(*)::int AS n FROM pg_tables WHERE schemaname='public'",
      )
    )[0].n,
    28,
  );
  assert.equal(
    (
      await read(
        "SELECT count(*)::int AS n FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind='r' AND NOT c.relrowsecurity",
      )
    )[0].n,
    0,
  );
  pass("28 current tables, repeatable installation, server-only access");
  const [real] = await read(
    "INSERT INTO public.users(name,email,password_hash,role) VALUES ('أمير فتحي','real-person@qa.invalid','test-not-a-login','craftsman') RETURNING id",
  );
  await run(
    `INSERT INTO public.craftsmen(user_id,slug,name,craft,city,phone,status) VALUES (${real.id},'amir-real','أمير فتحي','نجارة','القاهرة','01011223344','active')`,
  );
  await run(cleanup);
  await run(cleanup);
  assert.deepEqual(
    (await read("SELECT slug FROM public.craftsmen")).map((r) => r.slug),
    ["amir-real"],
  );
  pass("Cleanup is idempotent and preserves a similar genuine identity");
  const rows = await read(
    "SELECT count(*)::int AS n FROM public.users WHERE role='craftsman'",
  );
  assert.equal(rows[0].n, 1);
  assert.equal(
    (await read("SELECT count(*)::int AS n FROM public.reviews"))[0].n,
    0,
  );
  pass("No manufactured reviews or legacy craftsman accounts remain");
  const attempt = async (email) =>
    run(owner.replace("'YOUR-EMAIL@example.com'", `'${email}'`));
  await assert.rejects(() => attempt("real-person@qa.invalid"));
  assert.equal(
    (await read(`SELECT role FROM public.users WHERE id=${real.id}`))[0].role,
    "craftsman",
  );
  pass("Existing customers/craftsmen are never promoted to owner");
  const result = await attempt("release-owner@qa.invalid");
  const returned = Array.isArray(result)
    ? result.at(-1).rows[0]
    : result.rows?.[0];
  assert.ok(returned?.initial_password);
  const [login] = await read(
    "SELECT role,password_hash FROM public.users WHERE email='release-owner@qa.invalid'",
  );
  assert.equal(login.role, "owner");
  assert.ok(compareSync(returned.initial_password, login.password_hash));
  assert.notEqual(returned.initial_password, login.password_hash);
  pass(
    "Owner SQL returns one random password, storing only a compatible salted hash",
  );
  await assert.rejects(() => attempt("second-owner@qa.invalid"));
  assert.equal(
    (
      await read(
        "SELECT count(*)::int AS n FROM public.users WHERE role='owner'",
      )
    )[0].n,
    1,
  );
  pass("A second bootstrap cannot overwrite or add another owner");
} finally {
  await pool.end();
  if (created) await admin.execute(sql.raw(`DROP DATABASE "${dbName}"`));
  await adminPool.end();
  console.log("Disposable acceptance database removed.");
}
