import userRepository from "@/app/db/repository/user.repository.js";
import type { userLogin, userRegister } from "@/app/module/auth/auth.zod.js";
import { hash, verifyHash } from "@/app/common/utils/argon/hash.js";
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from "@/app/common/utils/jwt.js";
import {
  AppError,
  NotFoundError,
  UnauthorizedError,
} from "@/app/common/errors/app-error.js";
import { ErrorCode, HttpStatus } from "@/app/common/constants/error-codes.js";
import { redisRevokeToken } from "@/app/common/utils/redis.js";

export const registerService = async (body: userRegister) => {
  const { email, username, password, rememberMe } = body;

  await userRepository.ensureAvailable("email", email);
  await userRepository.ensureAvailable("username", username);

  const hashedPassword = await hash(password);

  const newUser = await userRepository.create({
    ...body,
    password: hashedPassword,
  });

  const accessToken = generateAccessToken(newUser);

  if (rememberMe) {
    const refreshToken = generateRefreshToken(newUser);

    return {
      newUser,
      accessToken,
      refreshToken,
    };
  }

  return {
    newUser,
    accessToken,
  };
};

export const loginService = async (body: userLogin) => {
  const { identifier, password, rememberMe } = body;

  if (!identifier) {
    throw new AppError(
      "Username or email is required",
      HttpStatus.BAD_REQUEST,
      ErrorCode.BAD_REQUEST,
    );
  }

  const user = await userRepository.findByEmailOrUsername(identifier, true);

  if (!user) {
    throw new UnauthorizedError(
      "Invalid credentials",
      ErrorCode.AUTH_INVALID_CREDENTIALS,
    );
  }

  const isPasswordValid = await verifyHash(user.password, password);

  if (!isPasswordValid) {
    throw new UnauthorizedError(
      "Invalid credentials",
      ErrorCode.AUTH_INVALID_CREDENTIALS,
    );
  }

  const updatedTokenUser = await userRepository.incrementTokenVersion(user.id);

  if (!updatedTokenUser) {
    throw new NotFoundError();
  }

  const accessToken = generateAccessToken(updatedTokenUser);

  if (rememberMe) {
    const refreshToken = generateRefreshToken(updatedTokenUser);
    return {
      user: updatedTokenUser,
      accessToken,
      refreshToken,
    };
  }

  return {
    user: updatedTokenUser,
    accessToken,
  };
};

export const logoutService = async ({
  jti,
  exp,
  userId,
}: {
  jti: string;
  exp: number;
  userId: string;
}): Promise<void> => {
  await redisRevokeToken(jti, exp);
  const updatedUser = await userRepository.incrementTokenVersion(userId);

  if (!updatedUser) {
    throw new NotFoundError();
  }
};

export const refreshTokenService = async (token: string) => {
  const payload = await verifyRefreshToken(token);

  if (!payload) {
    throw new UnauthorizedError(
      "Invalid refresh token",
      ErrorCode.AUTH_TOKEN_INVALID,
    );
  }

  const user = await userRepository.findById(payload.sub as string);

  if (!user) {
    throw new UnauthorizedError(
      "Invalid refresh token",
      ErrorCode.AUTH_TOKEN_INVALID,
    );
  }

  if (payload.tokenVersion !== user.tokenVersion) {
    throw new UnauthorizedError(
      "Refresh token has been revoked",
      ErrorCode.AUTH_TOKEN_INVALID,
    );
  }

  const updatedTokenUser = await userRepository.incrementTokenVersion(
    user.id,
    payload.tokenVersion,
  );

  if (!updatedTokenUser) {
    throw new UnauthorizedError(
      "Refresh token has already been used",
      ErrorCode.AUTH_TOKEN_INVALID,
    );
  }

  const accessToken = generateAccessToken(updatedTokenUser);
  const refreshToken = generateRefreshToken(updatedTokenUser);

  return {
    accessToken,
    refreshToken,
    user: updatedTokenUser,
  };
};
