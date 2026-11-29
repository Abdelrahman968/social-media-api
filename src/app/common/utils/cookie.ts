import {
  API_PREFIX,
  JWT_REFRESH_COOKIE_NAME,
  NODE_ENV,
} from "@/config/env.config.js";
import type { CookieOptions, Response } from "express";

const refreshTokenCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: NODE_ENV === "production",
  sameSite: "lax",
  path: `${API_PREFIX}/auth`,
  maxAge: 1000 * 60 * 60 * 24 * 7,
};

export const setRefreshTokenCookie = (res: Response, token: string) => {
  res.cookie(JWT_REFRESH_COOKIE_NAME, token, refreshTokenCookieOptions);
};

export const clearRefreshTokenCookie = (res: Response) => {
  res.clearCookie(JWT_REFRESH_COOKIE_NAME, refreshTokenCookieOptions);
};
