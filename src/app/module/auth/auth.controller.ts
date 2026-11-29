import { HttpStatus } from "@/app/common/constants/error-codes.js";
import { setRefreshTokenCookie } from "@/app/common/utils/cookie.js";
import { registerService } from "@/app/module/auth/auth.service.js";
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
