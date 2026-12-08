import type { NextFunction, Request, Response } from "express";
import multer from "multer";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";
import { removeUploadedFiles } from "./upload.middleware.js";

export function notFound(req: Request, _res: Response, next: NextFunction) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  // if a request fails after multer stored files, don't leave orphans on disk
  const files = (req as Request & { files?: Express.Multer.File[] }).files;
  if (Array.isArray(files) && files.length) {
    removeUploadedFiles(files.map((f) => `/uploads/${f.filename}`));
  }

  if (err instanceof ApiError) {
    return res.status(err.status).json({ success: false, message: err.message, details: err.details });
  }

  if (err instanceof multer.MulterError) {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? "Each image must be 5MB or smaller"
        : err.code === "LIMIT_FILE_COUNT" || err.code === "LIMIT_UNEXPECTED_FILE"
          ? "You can upload at most 8 images"
          : err.message;
    return res.status(422).json({ success: false, message });
  }

  // malformed JSON body
  if (err instanceof SyntaxError && "body" in err) {
    return res.status(400).json({ success: false, message: "Malformed JSON body" });
  }

  const pgCode = (err as { code?: string } | null)?.code;
  if (pgCode === "23505") return res.status(409).json({ success: false, message: "Resource already exists" });
  if (pgCode === "23503") return res.status(400).json({ success: false, message: "Referenced resource does not exist" });

  console.error("Unhandled error:", err);
  res.status(500).json({
    success: false,
    message: env.isProd ? "Something went wrong" : String((err as Error)?.message ?? err),
  });
}
