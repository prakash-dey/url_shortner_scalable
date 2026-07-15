import type { Response } from "express";

export type ApiMetadata = Record<string, unknown>;

export interface ApiSuccessResponse<T> {
  data: T;
  meta?: ApiMetadata;
}

export interface ApiErrorBody {
  code: string;
  message: string;
  details?: unknown;
}

export interface ApiErrorResponse {
  error: ApiErrorBody;
  requestId: string;
}

export function sendSuccess<T>(
  response: Response,
  statusCode: number,
  data: T,
  meta?: ApiMetadata
): Response<ApiSuccessResponse<T>> {
  const body: ApiSuccessResponse<T> = { data };

  if (meta !== undefined) {
    body.meta = meta;
  }

  return response.status(statusCode).json(body);
}

export function sendError(
  response: Response,
  statusCode: number,
  code: string,
  message: string,
  requestId: string,
  details?: unknown
): Response<ApiErrorResponse> {
  const error: ApiErrorBody = { code, message };

  if (details !== undefined) {
    error.details = details;
  }

  return response.status(statusCode).json({ error, requestId });
}
