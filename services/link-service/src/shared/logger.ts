import pino from "pino";

import { env } from "../config/env.js";

export const logger = pino({
  name: "urlshortener-link-service",
  level: env.LOG_LEVEL,
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "password",
      "*.password",
      "token",
      "*.token"
    ],
    censor: "[REDACTED]"
  }
});
