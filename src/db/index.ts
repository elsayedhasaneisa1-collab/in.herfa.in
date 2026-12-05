import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

/**
 * Supabase-ready data layer. SSL is enabled automatically for Supabase hosts.
 * Hardened for resource safety:
 *  - small pool (configurable) so serverless instances don't exhaust connections
 *  - per-statement timeout so no runaway query can pin the database
 *  - idle/connection timeouts + bounded queue
 */
const databaseUrl = process.env.SUPABASE_DB_URL ?? process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL (or SUPABASE_DB_URL) is required");
}

const needsSsl =
  /supabase\.(co|com|in)/i.test(databaseUrl) ||
  /sslmode=require/i.test(databaseUrl) ||
  process.env.PGSSLMODE === "require";

const poolMax = Math.min(20, Math.max(2, Number(process.env.DATABASE_POOL_MAX ?? 8) || 8));
const statementTimeout = Math.min(30_000, Math.max(2_000, Number(process.env.DATABASE_STATEMENT_TIMEOUT_MS ?? 8_000) || 8_000));

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

export const pool =
  globalForDb.__arenaNextJsPostgresqlPool ??
  new Pool({
    connectionString: databaseUrl,
    max: poolMax,
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 8_000,
    statement_timeout: statementTimeout,
    query_timeout: statementTimeout,
    application_name: "hirfati-web",
    allowExitOnIdle: true,
    ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
  });

pool.on("error", () => {
  /* a broken idle connection must never crash the process */
});

if (process.env.NODE_ENV !== "production") {
  globalForDb.__arenaNextJsPostgresqlPool = pool;
}

export const db = drizzle(pool);
