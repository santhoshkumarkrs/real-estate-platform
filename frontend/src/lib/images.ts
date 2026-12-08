import { API_URL } from "./api";

const API_ORIGIN = API_URL.replace(/\/api\/?$/, "");

/** Uploaded images are stored as "/uploads/xyz.jpg" and served by the API server. */
export function imageSrc(path: string): string {
  return /^https?:\/\//.test(path) ? path : `${API_ORIGIN}${path}`;
}
