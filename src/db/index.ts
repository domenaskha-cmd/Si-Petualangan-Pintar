import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";

/** True when the server has a database connection string configured. */
export const isDatabaseConfigured = databaseUrl.length > 0;

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

// Important: never throw at module load. A missing DATABASE_URL used to crash
// the route module (and therefore every login) with an opaque 500. Instead we
// create a pool that fails fast and let the route report a clear message.
export const pool: Pool =
  globalForDb.__arenaNextJsPostgresqlPool ??
  new Pool(
    isDatabaseConfigured
      ? {
          connectionString: databaseUrl,
          connectionTimeoutMillis: 6000,
          idleTimeoutMillis: 15000,
          max: 5,
        }
      : {
          // Never connected: ensureDatabaseReady() refuses before any query.
          connectionString:
            "postgresql://not-configured:not-configured@127.0.0.1:1/not-configured",
          connectionTimeoutMillis: 1000,
          max: 1,
        }
  );

// Idle clients can emit 'error' (e.g. database restarted). Without a listener
// Node treats it as an unhandled error, so log it and keep serving.
pool.on("error", (err) => {
  console.error("[db] Koneksi database idle bermasalah:", err.message);
});

if (process.env.NODE_ENV !== "production") {
  globalForDb.__arenaNextJsPostgresqlPool = pool;
}

export const db = drizzle(pool, { schema });
