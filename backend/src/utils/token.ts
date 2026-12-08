import crypto from "crypto";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export interface AuthUser {
  id: number;
  email: string;
}

export function signAccessToken(user: AuthUser): string {
  return jwt.sign({ email: user.email }, env.accessSecret, {
    subject: String(user.id),
    expiresIn: env.accessTtlSeconds,
  });
}

export function verifyAccessToken(token: string): AuthUser {
  const payload = jwt.verify(token, env.accessSecret) as jwt.JwtPayload;
  const id = Number(payload.sub);
  if (!Number.isInteger(id) || typeof payload.email !== "string") {
    throw new Error("Malformed token payload");
  }
  return { id, email: payload.email };
}

/** Refresh tokens are opaque-to-client JWTs with a unique jti; only a SHA-256 hash is stored. */
export function signRefreshToken(userId: number): string {
  return jwt.sign({}, env.refreshSecret, {
    subject: String(userId),
    expiresIn: env.refreshTtlDays * 24 * 60 * 60,
    jwtid: crypto.randomUUID(),
  });
}

export function verifyRefreshToken(token: string): { userId: number } {
  const payload = jwt.verify(token, env.refreshSecret) as jwt.JwtPayload;
  const userId = Number(payload.sub);
  if (!Number.isInteger(userId)) throw new Error("Malformed token payload");
  return { userId };
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}
