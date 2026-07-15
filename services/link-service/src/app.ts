import express, { type Express } from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";

import { checkDatabaseConnection } from "./plugins/database.js";
import { sendError, sendSuccess } from "./shared/http/api-response.js";
import { errorHandler } from "./shared/http/error-handler.js";
import { notFoundHandler } from "./shared/http/not-found-handler.js";
import { logger } from "./shared/logger.js";

export function createApp(): Express {
  const app = express();

  app.disable("x-powered-by");
  app.use(pinoHttp({ logger }));
  app.use(helmet());
  app.use(express.json({ limit: "16kb" }));

  app.get("/health/live", (_request, response) => {
    return sendSuccess(response, 200, {
      status: "ok",
      service: "urlshortener-link-service"
    });
  });

  app.get("/health/ready", async (request, response) => {
    try {
      await checkDatabaseConnection();

      return sendSuccess(response, 200, {
        status: "ready",
        service: "urlshortener-link-service",
        dependencies: {
          database: "connected"
        }
      });
    } catch (error) {
      request.log.warn({ err: error }, "Database readiness check failed");

      return sendError(
        response,
        503,
        "SERVICE_NOT_READY",
        "The service is not ready to accept traffic",
        String(request.id),
        { database: "disconnected" }
      );
    }
  });

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
