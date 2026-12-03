import { ErrorCode, HttpStatus } from "@/app/common/constants/error-codes.js";
import { AppError, BadRequestError } from "@/app/common/errors/app-error.js";
import {
  clearRefreshTokenCookie,
  setRefreshTokenCookie,
} from "@/app/common/utils/cookie.js";
import {
  changePasswordService,
  forgotPasswordService,
  getGoogleAuthUrlService,
  googleCallbackService,
  googleIdTokenService,
  loginService,
  logoutService,
  refreshTokenService,
  registerService,
  resendVerificationService,
  resetPasswordService,
  verifyEmailService,
} from "@/app/module/auth/auth.service.js";
import { CLIENT_URL, JWT_REFRESH_COOKIE_NAME } from "@/config/env.config.js";
import type { NextFunction, Request, RequestHandler, Response } from "express";

export const registerController: RequestHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { newUser } = await registerService(res.locals.validatedBody);

    res.status(HttpStatus.CREATED).json({
      message:
        "User created successfully. Please check your email for the verification code.",
      user: newUser,
    });
  } catch (error) {
    next(error);
  }
};

export const verifyEmailController: RequestHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { user, accessToken, refreshToken } = await verifyEmailService(
      res.locals.validatedBody,
    );

    setRefreshTokenCookie(res, refreshToken);

    res.status(HttpStatus.OK).json({
      message: "Email verified successfully",
      user,
      accessToken,
    });
  } catch (error) {
    next(error);
  }
};

export const resendVerificationController: RequestHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    await resendVerificationService(res.locals.validatedBody);

    res.status(HttpStatus.OK).json({
      message:
        "If an unverified account exists with this email, a verification code has been sent.",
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
        user,
        accessToken,
      });
    }

    setRefreshTokenCookie(res, refreshToken);

    res.status(HttpStatus.OK).json({
      message: "Login successfully",
      user,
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
    const token =
      req.cookies?.[JWT_REFRESH_COOKIE_NAME] ?? req.body?.refreshToken;

    if (!token || typeof token !== "string") {
      throw new AppError(
        "Refresh token is required",
        HttpStatus.UNAUTHORIZED,
        ErrorCode.AUTH_UNAUTHORIZED,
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

export const forgotPasswordController: RequestHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    await forgotPasswordService(res.locals.validatedBody);

    res.status(HttpStatus.OK).json({
      message:
        "If an account exists with this email, a password reset code has been sent.",
    });
  } catch (error) {
    next(error);
  }
};

export const resetPasswordController: RequestHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    await resetPasswordService(res.locals.validatedBody);

    clearRefreshTokenCookie(res);

    res.status(HttpStatus.OK).json({
      message: "Password has been reset successfully",
    });
  } catch (error) {
    next(error);
  }
};

export const changePasswordController: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    await changePasswordService(req.user!.id, res.locals.validatedBody);

    clearRefreshTokenCookie(res);

    res.status(HttpStatus.OK).json({
      message: "Password changed successfully. Please log in again.",
    });
  } catch (error) {
    next(error);
  }
};

export const googleAuthRedirectController: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const url = await getGoogleAuthUrlService();

    if (req.query.mode === "url") {
      res.status(HttpStatus.OK).json({ url });
      return;
    }

    res.redirect(url);
  } catch (error) {
    next(error);
  }
};

export const googleAuthCallbackController: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const code = req.query.code;
    const state = req.query.state;

    if (typeof code !== "string" || typeof state !== "string") {
      throw new BadRequestError("Missing Google OAuth code or state");
    }

    const { user, accessToken, refreshToken } = await googleCallbackService(
      code,
      state,
    );

    if (refreshToken) {
      setRefreshTokenCookie(res, refreshToken);
    }

    if (CLIENT_URL) {
      const redirectUrl = new URL("/auth/callback", CLIENT_URL);
      redirectUrl.searchParams.set("accessToken", accessToken);
      res.redirect(redirectUrl.toString());
      return;
    }

    res.status(HttpStatus.OK).json({
      message: "Google authentication successful",
      user,
      accessToken,
    });
  } catch (error) {
    next(error);
  }
};

export const googleIdTokenController: RequestHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { user, accessToken, refreshToken } = await googleIdTokenService(
      res.locals.validatedBody,
    );

    if (!refreshToken) {
      clearRefreshTokenCookie(res);
    } else {
      setRefreshTokenCookie(res, refreshToken);
    }

    res.status(HttpStatus.OK).json({
      message: "Google authentication successful",
      user,
      accessToken,
    });
  } catch (error) {
    next(error);
  }
};
