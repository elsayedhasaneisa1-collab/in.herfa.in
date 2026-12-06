import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

/**
 * Supabase-ready data layer. SSL is enabled automatically for Supabase hosts.
 * Hardened for resource safety:
 *  - small pool (configurable) so serverless instances don't exhaust connections
 *  - per-statement timeout so no runaway query can pin the database
 *  - idle/connection timeouts + bounded queue
 */
const databaseUrl = process.env.DATABASE_URL ?? process.env.SUPABASE_DB_URL;

/** False when DATABASE_URL is missing — queries then fail fast and pages fall back softly. */
export const dbConfigured = Boolean(databaseUrl);
if (!databaseUrl) {
  console.error("[db] DATABASE_URL is not set — add the Supabase Transaction pooler URL (port 6543) in Vercel.");
}

const needsSsl =
  /supabase\.(co|com|in)/i.test(databaseUrl ?? "") ||
  /sslmode=require/i.test(databaseUrl ?? "") ||
  process.env.PGSSLMODE === "require";

// Supabase transaction pooler (port 6543) rejects some startup parameters.
const isPooler = /pooler\.supabase\.com|:6543\b|pgbouncer=true/i.test(databaseUrl ?? "");

// Serverless (Vercel) runs many instances: keep each pool small so Supabase's pooler is never exhausted.
const defaultPool = process.env.VERCEL ? 3 : 10;
const poolMax = Math.min(20, Math.max(1, Number(process.env.DATABASE_POOL_MAX ?? defaultPool) || defaultPool));
const statementTimeout = Math.min(30_000, Math.max(2_000, Number(process.env.DATABASE_STATEMENT_TIMEOUT_MS ?? 8_000) || 8_000));

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

export const pool =
  globalForDb.__arenaNextJsPostgresqlPool ??
  new Pool({
    connectionString: databaseUrl || "postgresql://unset:unset@127.0.0.1:1/unset",
    max: poolMax,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    keepAlive: true,
    maxUses: 7_500,
    ...(isPooler ? {} : { statement_timeout: statementTimeout }),
    query_timeout: statementTimeout,
    application_name: "hirfati-web",
    allowExitOnIdle: true,
    ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
  });

pool.on("error", () => {
  /* a broken idle connection must never crash the process */
});

// One pool per process (also in production).
globalForDb.__arenaNextJsPostgresqlPool = pool;

export const db = drizzle(pool);
