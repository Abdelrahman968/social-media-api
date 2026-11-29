import { ErrorCode } from "@/app/common/constants/error-codes.js";
import { UnauthorizedError } from "@/app/common/errors/app-error.js";
import type { IUser } from "@/app/common/types/user.types.js";
import {
  AUDIENCE_NAME,
  ISSUER_NAME,
  JWT_ACCESS_EXPIRES_IN,
  JWT_ACCESS_SECRET,
  JWT_REFRESH_EXPIRES_IN,
  JWT_REFRESH_SECRET,
} from "@/config/env.config.js";
import jwt from "jsonwebtoken";
import { v4 as uuidv4 } from "uuid";

export const generateAccessToken = (
  user: Omit<IUser, "password"> & { id: string },
) => {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      isActive: user.isActive,
      type: "access",
    },
    JWT_ACCESS_SECRET,
    {
      expiresIn: JWT_ACCESS_EXPIRES_IN,
      issuer: ISSUER_NAME,
      audience: AUDIENCE_NAME,
      jwtid: uuidv4(),
    },
  );
};

export const generateRefreshToken = (
  user: Omit<IUser, "password"> & { id: string },
) => {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      isActive: user.isActive,
      type: "refresh",
    },
    JWT_REFRESH_SECRET,
    {
      expiresIn: JWT_REFRESH_EXPIRES_IN,
      issuer: ISSUER_NAME,
      audience: AUDIENCE_NAME,
      jwtid: uuidv4(),
    },
  );
};

export const verifyRefreshToken = (refreshToken: string) => {
  try {
    const payload = jwt.verify(refreshToken, JWT_REFRESH_SECRET, {
      issuer: ISSUER_NAME,
      audience: AUDIENCE_NAME,
    });

    if (
      typeof payload !== "object" ||
      payload.type !== "refresh" ||
      !payload.sub
    ) {
      throw new UnauthorizedError(
        "Invalid refresh token",
        ErrorCode.AUTH_TOKEN_INVALID,
      );
    }

    return payload;
  } catch (error) {
    throw new UnauthorizedError(
      "Invalid refresh token",
      ErrorCode.AUTH_TOKEN_INVALID,
    );
  }
};

export const getTokenExpiration = (token: string) => {
  const payload = jwt.decode(token);

  if (!payload || typeof payload !== "object" || !payload.exp) {
    throw new UnauthorizedError(
      "Invalid refresh token",
      ErrorCode.AUTH_TOKEN_INVALID,
    );
  }

  return new Date(payload.exp * 1000);
};
