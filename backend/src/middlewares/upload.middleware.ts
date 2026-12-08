import crypto from "crypto";
import fs from "fs";
import path from "path";
import multer from "multer";
import { MAX_IMAGE_SIZE_MB, MAX_IMAGES } from "../constants.js";
import { ApiError } from "../utils/ApiError.js";

export const uploadDir = path.join(process.cwd(), "uploads");
fs.mkdirSync(uploadDir, { recursive: true });

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  // never trust the client file name: random name + extension derived from the verified mime type
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${crypto.randomUUID()}${MIME_TO_EXT[file.mimetype]}`),
});

export const uploadImages = multer({
  storage,
  limits: { fileSize: MAX_IMAGE_SIZE_MB * 1024 * 1024, files: MAX_IMAGES },
  fileFilter: (_req, file, cb) => {
    if (MIME_TO_EXT[file.mimetype]) return cb(null, true);
    cb(new ApiError(422, "Only JPEG, PNG or WebP images are allowed"));
  },
}).array("images", MAX_IMAGES);

export const publicPathFor = (filename: string) => `/uploads/${filename}`;

export function removeUploadedFiles(urls: string[]) {
  for (const url of urls) {
    if (!url.startsWith("/uploads/")) continue;
    const file = path.join(uploadDir, path.basename(url));
    fs.unlink(file, () => undefined); // best effort
  }
}
