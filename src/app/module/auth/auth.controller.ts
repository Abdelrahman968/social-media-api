import { HttpStatus } from "@/app/common/constants/error-codes.js";
import { setRefreshTokenCookie } from "@/app/common/utils/cookie.js";
import {
  loginService,
  registerService,
} from "@/app/module/auth/auth.service.js";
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
