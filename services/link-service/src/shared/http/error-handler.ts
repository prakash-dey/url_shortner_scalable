import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";

import { AppError } from "./app-error.js";
import { sendError } from "./api-response.js";

function requestIdOf(id: unknown): string {
  return typeof id === "string" || typeof id === "number"
    ? String(id)
    : "unknown";
}

function isMalformedJsonError(
  error: unknown
): error is SyntaxError & { status: number } {
  return (
    error instanceof SyntaxError &&
    "status" in error &&
    error.status === 400
  );
}

export const errorHandler: ErrorRequestHandler = (
  error,
  request,
  response,
  _next
) => {
  const requestId = requestIdOf(request.id);

  if (error instanceof ZodError) {
    request.log.warn({ err: error }, "Request validation failed");

    sendError(
      response,
      400,
      "VALIDATION_ERROR",
      "The request contains invalid data",
      requestId,
      error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message
      }))
    );
    return;
  }

  if (isMalformedJsonError(error)) {
    request.log.warn({ err: error }, "Malformed JSON request body");

    sendError(
      response,
      400,
      "MALFORMED_JSON",
      "The request body contains invalid JSON",
      requestId
    );
    return;
  }

  if (error instanceof AppError) {
    request.log.warn(
      { err: error, errorCode: error.code },
      "Request failed"
    );

    sendError(
      response,
      error.statusCode,
      error.code,
      error.message,
      requestId,
      error.details
    );
    return;
  }

  request.log.error({ err: error }, "Unhandled request error");

  sendError(
    response,
    500,
    "INTERNAL_SERVER_ERROR",
    "An unexpected error occurred",
    requestId
  );
};
