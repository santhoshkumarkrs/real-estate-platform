import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";
import { ApiError } from "../utils/ApiError.js";

/**
 * Validates `{ body, query, params }` against a zod schema.
 * - body is replaced with the parsed (coerced / trimmed) value
 * - query & params are exposed as `req.validated` (req.query is a getter in Express 5)
 */
export const validate =
  (schema: ZodType) => (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse({ body: req.body ?? {}, query: req.query, params: req.params });

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.slice(1).map(String).join("."),
        message: issue.message,
      }));
      return next(new ApiError(422, details[0]?.message ?? "Validation failed", details));
    }

    const data = result.data as { body?: unknown; query?: unknown; params?: unknown };
    if (data.body !== undefined) req.body = data.body;
    req.validated = { query: data.query, params: data.params };
    next();
  };
