import type { CookieOptions, Request, Response } from "express";
import { env } from "../config/env.js";
import * as authService from "../services/auth.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const REFRESH_COOKIE = "refresh_token";

const cookieOptions: CookieOptions = {
  httpOnly: true, // not readable by JS -> safe from XSS token theft
  secure: env.isProd,
  sameSite: "lax",
  path: "/api/auth", // only sent to auth endpoints
  maxAge: env.refreshTtlDays * 24 * 60 * 60 * 1000,
};

function sendSession(res: Response, status: number, session: authService.Session) {
  res.cookie(REFRESH_COOKIE, session.refreshToken, cookieOptions);
  res.status(status).json({
    success: true,
    data: { user: session.user, accessToken: session.accessToken },
  });
}

export const register = asyncHandler(async (req: Request, res: Response) => {
  sendSession(res, 201, await authService.registerUser(req.body));
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body as { email: string; password: string };
  sendSession(res, 200, await authService.loginUser(email, password));
});

export const refresh = asyncHandler(async (req: Request, res: Response) => {
  try {
    sendSession(res, 200, await authService.refreshSession(req.cookies?.[REFRESH_COOKIE]));
  } catch (err) {
    res.clearCookie(REFRESH_COOKIE, { ...cookieOptions, maxAge: undefined });
    throw err;
  }
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  await authService.logoutUser(req.cookies?.[REFRESH_COOKIE]);
  res.clearCookie(REFRESH_COOKIE, { ...cookieOptions, maxAge: undefined });
  res.json({ success: true, message: "Logged out" });
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  res.json({ success: true, data: await authService.getUserById(req.user!.id) });
});
