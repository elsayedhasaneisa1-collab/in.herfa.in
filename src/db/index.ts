import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

/**
 * Data layer is Supabase-ready: point SUPABASE_DB_URL (or DATABASE_URL) at your
 * Supabase Postgres connection string and SSL is enabled automatically.
 * The same Drizzle schema/migrations run on Supabase unchanged.
 */
const databaseUrl = process.env.SUPABASE_DB_URL ?? process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL (or SUPABASE_DB_URL) is required");
}

const needsSsl =
  /supabase\.(co|com|in)/i.test(databaseUrl) ||
  /sslmode=require/i.test(databaseUrl) ||
  process.env.PGSSLMODE === "require";

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

export const pool =
  globalForDb.__arenaNextJsPostgresqlPool ??
  new Pool({
    connectionString: databaseUrl,
    max: 10,
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 10_000,
    ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__arenaNextJsPostgresqlPool = pool;
}

export const db = drizzle(pool);
