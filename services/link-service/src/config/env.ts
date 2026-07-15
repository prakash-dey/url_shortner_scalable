import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  HOST: z.string().default("0.0.0.0"),
  PORT: z.coerce
    .number()
    .int()
    .min(1)
    .max(65535)
    .default(3001),
  LOG_LEVEL: z
    .enum(["trace", "debug", "info", "warn", "error", "fatal"])
    .default("info"),
  DATABASE_URL: z
    .string()
    .min(1, "DATABASE_URL is required")
    .refine(
      (value) => value.startsWith("postgresql://"),
      "DATABASE_URL must be a PostgreSQL connection URL"
    ),
  DB_POOL_MAX: z.coerce
    .number()
    .int()
    .min(1)
    .max(50)
    .default(10),

  DB_IDLE_TIMEOUT_MS: z.coerce
    .number()
    .int()
    .positive()
    .default(10000),

  DB_CONNECTION_TIMEOUT_MS: z.coerce
    .number()
    .int()
    .positive()
    .default(2000),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  throw new Error(
    `Invalid environment configuration: ${JSON.stringify(result.error.flatten().fieldErrors)}`
  );
}

export const env = result.data;
