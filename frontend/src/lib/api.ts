import type { AuthPayload } from "@/types/user";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api";

/** Access token lives in memory only (never localStorage) - the refresh cookie restores it after a reload. */
let accessToken: string | null = null;
let onAuthLost: (() => void) | null = null;

export const setAccessToken = (token: string | null) => {
  accessToken = token;
};
export const setAuthLostHandler = (fn: (() => void) | null) => {
  onAuthLost = fn;
};

export interface FieldError {
  field: string;
  message: string;
}

export class ApiClientError extends Error {
  status: number;
  details: FieldError[];
  constructor(message: string, status: number, details: FieldError[] = []) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.details = details;
  }
  /** { email: "Enter a valid email", ... } */
  get fieldErrors(): Record<string, string> {
    return Object.fromEntries(this.details.filter((d) => d.field).map((d) => [d.field, d.message]));
  }
}

let refreshing: Promise<AuthPayload | null> | null = null;

/** Exchanges the httpOnly refresh cookie for a new access token. Concurrent callers share one request. */
export function refreshSession(): Promise<AuthPayload | null> {
  if (!refreshing) {
    refreshing = fetch(`${API_URL}/auth/refresh`, { method: "POST", credentials: "include" })
      .then(async (res) => {
        if (!res.ok) return null;
        const body = (await res.json()) as { data: AuthPayload };
        accessToken = body.data.accessToken;
        return body.data;
      })
      .catch(() => null)
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

export async function apiFetch<T>(path: string, options: RequestInit = {}, retry = true): Promise<T> {
  const headers = new Headers(options.headers);
  const isForm = typeof FormData !== "undefined" && options.body instanceof FormData;
  if (options.body && !isForm && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { ...options, headers, credentials: "include", cache: "no-store" });
  } catch {
    throw new ApiClientError("Cannot reach the server. Please check your connection and try again.", 0);
  }

  if (res.status === 401 && retry && !path.startsWith("/auth/")) {
    const session = await refreshSession();
    if (session) return apiFetch<T>(path, options, false);
    setAccessToken(null);
    onAuthLost?.();
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiClientError(body.message || `Request failed (${res.status})`, res.status, body.details ?? []);
  }
  return res.json() as Promise<T>;
}
