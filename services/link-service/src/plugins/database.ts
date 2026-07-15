import { Pool } from "pg";

import { env } from "../config/env.js";
import { logger } from "../shared/logger.js";

export const databasePool = new Pool({
  connectionString: env.DATABASE_URL,
  application_name: "urlshortener-link-service",
  max: env.DB_POOL_MAX,
  idleTimeoutMillis: env.DB_IDLE_TIMEOUT_MS,
  connectionTimeoutMillis: env.DB_CONNECTION_TIMEOUT_MS
});

databasePool.on("error", (error) => {
  logger.error({ err: error }, "Unexpected PostgreSQL pool error");
});

export async function checkDatabaseConnection(): Promise<void> {
  await databasePool.query("SELECT 1");
}
