import { HttpStatus } from "@/app/common/constants/error-codes.js";
import { AppError } from "@/app/common/errors/app-error.js";
import {
  clearRefreshTokenCookie,
  setRefreshTokenCookie,
} from "@/app/common/utils/cookie.js";
import {
  loginService,
  logoutService,
  refreshTokenService,
  registerService,
} from "@/app/module/auth/auth.service.js";
import { JWT_REFRESH_COOKIE_NAME } from "@/config/env.config.js";
import type { NextFunction, Request, RequestHandler, Response } from "express";

export const registerController: RequestHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { accessToken, newUser, refreshToken } = await registerService(
      res.locals.validatedBody,
    );

    if (!refreshToken) {
      clearRefreshTokenCookie(res);

      return res.status(HttpStatus.CREATED).json({
        message: "User created successfully",
        user: newUser,
        accessToken,
      });
    }

    setRefreshTokenCookie(res, refreshToken);

    res.status(HttpStatus.CREATED).json({
      message: "User created successfully",
      user: newUser,
      accessToken,
    });
  } catch (error) {
    next(error);
  }
};

export const loginController: RequestHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { accessToken, user, refreshToken } = await loginService(
      res.locals.validatedBody,
    );

    if (!refreshToken) {
      clearRefreshTokenCookie(res);

      return res.status(HttpStatus.OK).json({
        message: "Login successfully",
        user: user,
        accessToken,
      });
    }

    setRefreshTokenCookie(res, refreshToken);

    res.status(HttpStatus.OK).json({
      message: "Login successfully",
      user: user,
      accessToken,
    });
  } catch (error) {
    next(error);
  }
};

export const logoutController: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (req.user) {
      await logoutService({
        jti: req.user.jti,
        exp: req.user.exp,
        userId: req.user.id,
      });
    }

    clearRefreshTokenCookie(res);

    res.status(HttpStatus.OK).json({
      message: "Logout successfully",
    });
  } catch (error) {
    next(error);
  }
};

export const refreshTokenController: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const token = req.cookies[JWT_REFRESH_COOKIE_NAME];

    if (!token) {
      throw new AppError(
        "Refresh token is required",
        HttpStatus.UNAUTHORIZED,
        "REFRESH_TOKEN_REQUIRED",
      );
    }

    const result = await refreshTokenService(token);

    setRefreshTokenCookie(res, result.refreshToken);

    res.status(HttpStatus.OK).json({
      message: "Token refreshed successfully",
      user: result.user,
      accessToken: result.accessToken,
    });
  } catch (error) {
    next(error);
  }
};
