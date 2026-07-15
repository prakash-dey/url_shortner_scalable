import type { RequestHandler } from "express";
import type { ZodType } from "zod";

export function validateBody<T>(
  schema: ZodType<T>
): RequestHandler {
  return async (request, _response, next) => {
    try {
      request.body = await schema.parseAsync(request.body);
      next();
    } catch (error) {
      next(error);
    }
  };
}