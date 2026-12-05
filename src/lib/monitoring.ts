import { sql } from "drizzle-orm";
import { db, pool } from "@/db";

/** Lightweight database health snapshot for the owner's security screen. */
export async function databaseHealth() {
  try {
    const [row] = await db.execute<{
      size_bytes: string;
      connections: number;
      max_connections: string;
      longest_seconds: number;
    }>(sql`
      select
        pg_database_size(current_database())::text as size_bytes,
        (select count(*)::int from pg_stat_activity where datname = current_database()) as connections,
        current_setting('max_connections') as max_connections,
        coalesce((select max(extract(epoch from now() - query_start))::int
          from pg_stat_activity
          where datname = current_database() and state <> 'idle'), 0) as longest_seconds
    `).then((r) => (r as unknown as { rows: Array<{ size_bytes: string; connections: number; max_connections: string; longest_seconds: number }> }).rows);
    const sizeMb = Math.round(Number(row?.size_bytes ?? 0) / 1024 / 1024);
    return {
      ok: true,
      sizeMb,
      connections: row?.connections ?? 0,
      maxConnections: Number(row?.max_connections ?? 0),
      poolTotal: pool.totalCount,
      poolIdle: pool.idleCount,
      poolWaiting: pool.waitingCount,
      longestSeconds: row?.longest_seconds ?? 0,
    };
  } catch {
    return {
      ok: false,
      sizeMb: 0,
      connections: 0,
      maxConnections: 0,
      poolTotal: pool.totalCount,
      poolIdle: pool.idleCount,
      poolWaiting: pool.waitingCount,
      longestSeconds: 0,
    };
  }
}
