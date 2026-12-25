/**
 * Database connection — Neon PostgreSQL via node-postgres.
 *
 * Uses the DATABASE_URL environment variable (pooled Neon connection string).
 * Never exposes credentials to client-side code.
 *
 * In Vercel serverless functions each invocation is short-lived, so we keep
 * max pool size at 1 and let Neon's own connection pooler (PgBouncer) handle
 * concurrency at the infrastructure level. This avoids "too many connections"
 * errors on the free tier.
 */
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.warn(
    "[db] DATABASE_URL is not set. Prediction history and analytics will be " +
      "unavailable. Add DATABASE_URL to .env (locally) or Vercel environment variables.",
  );
}

// Global pool singleton — reused across hot-reload cycles in development.
const globalForDb = globalThis as typeof globalThis & { __pgPool?: Pool };

let pool: Pool | undefined;
let db: ReturnType<typeof drizzle> | undefined;

if (databaseUrl) {
  pool =
    globalForDb.__pgPool ??
    new Pool({
      connectionString: databaseUrl,
      // Neon's pooler handles concurrency; keep this at 1 for serverless.
      max: process.env.NODE_ENV === "production" ? 1 : 5,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 10_000,
      // Neon requires SSL; the connection string already carries sslmode=require
      // but node-postgres needs this flag when the host uses a self-signed cert.
      ssl: { rejectUnauthorized: false },
    });

  if (process.env.NODE_ENV !== "production") {
    globalForDb.__pgPool = pool;
  }

  db = drizzle(pool);
}

export { pool, db };

/** True when DATABASE_URL is absent (no DB configured). */
export const DB_UNAVAILABLE = !databaseUrl;
