import { ErrorCode, HttpStatus } from "@/app/common/constants/error-codes.js";
import { AppError, UnauthorizedError } from "@/app/common/errors/app-error.js";
import { redisIsTokenRevoked } from "@/app/common/utils/redis.js";
import userRepository from "@/app/db/repository/user.repository.js";
import {
  AUDIENCE_NAME,
  ISSUER_NAME,
  JWT_ACCESS_SECRET,
} from "@/config/env.config.js";
import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

export const authenticate = async (
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const authorization = req.headers.authorization;

    if (!authorization) {
      throw new AppError(
        "Authorization header is missing",
        HttpStatus.UNAUTHORIZED,
        ErrorCode.AUTH_UNAUTHORIZED,
      );
    }

    const [schema, token, ...rest]: string[] = authorization.split(" ");

    if (schema !== "Bearer" || !token || rest.length > 0) {
      throw new AppError(
        "Authorization header is invalid",
        HttpStatus.UNAUTHORIZED,
        ErrorCode.AUTH_UNAUTHORIZED,
      );
    }

    const payload = jwt.verify(token, JWT_ACCESS_SECRET, {
      issuer: ISSUER_NAME,
      audience: AUDIENCE_NAME,
    });

    if (
      typeof payload !== "object" ||
      payload.type !== "access" ||
      !payload.sub ||
      !payload.jti ||
      !payload.exp
    ) {
      throw new AppError(
        "Invalid access token",
        HttpStatus.UNAUTHORIZED,
        ErrorCode.AUTH_UNAUTHORIZED,
      );
    }

    const user = await userRepository.findById(payload.sub);

    if (!user || user.tokenVersion !== payload.tokenVersion) {
      throw new UnauthorizedError(
        "Token has been revoked",
        ErrorCode.AUTH_TOKEN_INVALID,
      );
    }

    const isRevoked = await redisIsTokenRevoked(payload.jti);

    if (isRevoked) {
      throw new AppError(
        "Access token has been revoked",
        HttpStatus.UNAUTHORIZED,
        ErrorCode.AUTH_UNAUTHORIZED,
      );
    }

    req.user = {
      id: payload.sub,
      role: payload.role,
      jti: payload.jti,
      exp: payload.exp,
    };

    next();
  } catch (error) {
    next(error);
  }
};
