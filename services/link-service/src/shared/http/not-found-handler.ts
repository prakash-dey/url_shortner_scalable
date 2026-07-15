import type { RequestHandler } from "express";

import { AppError } from "./app-error.js";

export const notFoundHandler: RequestHandler = (
  _request,
  _response,
  next
) => {
  next(new AppError(404, "ROUTE_NOT_FOUND", "The requested route does not exist"));
};
