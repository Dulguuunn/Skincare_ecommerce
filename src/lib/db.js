// PostgreSQL connection pool singleton.
// Using a global variable prevents creating new pools on every hot-reload in dev.
import { Pool } from "pg";

/** @type {Pool} */
let pool;

if (!global._pgPool) {
  global._pgPool = new Pool({
    connectionString: process.env.DATABASE_URL,
    // Keep a small pool — Next.js Route Handlers are serverless-style
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  });

  // Log connection errors so they're visible in the terminal
  global._pgPool.on("error", (err) => {
    console.error("[DB] Unexpected pool error:", err.message);
  });
}

pool = global._pgPool;

export default pool;
