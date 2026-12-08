import { rateLimit } from "express-rate-limit";
import type { Request } from "express";

const message = (text: string) => ({ success: false, message: text });

/** Safety net for every route. */
export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 1500,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: message("Too many requests, please slow down."),
});

/** Brute-force protection for login / register. Successful logins do not count. */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: message("Too many attempts. Please try again in 15 minutes."),
});

/** Throttle listing writes per authenticated user. */
export const writeLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 60,
  keyGenerator: (req: Request) => `user:${req.user?.id ?? "anon"}`,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: message("Too many listing changes. Please try again later."),
});

/** Spam control: max 5 inquiries per user per 10 minutes (runs after `authenticate`). */
export const inquiryLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 5,
  keyGenerator: (req: Request) => `user:${req.user?.id ?? "anon"}`,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: message("You are sending inquiries too quickly. Please wait a few minutes."),
});
