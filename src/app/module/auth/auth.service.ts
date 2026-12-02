import userRepository from "@/app/db/repository/user.repository.js";
import type { userLogin, userRegister } from "@/app/module/auth/auth.zod.js";
import { hash, verifyHash } from "@/app/common/utils/argon/hash.js";
import {
  generateAccessToken,
  generateRefreshToken,
} from "@/app/common/utils/jwt.js";
import { AppError, UnauthorizedError } from "@/app/common/errors/app-error.js";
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

  const user = await userRepository.findByEmailOrUsername(identifier);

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

  const accessToken = generateAccessToken(user);

  if (rememberMe) {
    const refreshToken = generateRefreshToken(user);
    return {
      user,
      accessToken,
      refreshToken,
    };
  }

  return {
    user,
    accessToken,
  };
};

export const logoutService = async ({
  jti,
  exp,
}: {
  jti: string;
  exp: number;
}): Promise<void> => {
  await redisRevokeToken(jti, exp);
};
