import { ErrorCode, HttpStatus } from "@/app/common/constants/error-codes.js";
import {
  AppError,
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  RateLimitError,
  UnauthorizedError,
} from "@/app/common/errors/app-error.js";
import { AuthProvider, Role } from "@/app/common/types/user.types.js";
import { hash, verifyHash } from "@/app/common/utils/argon/hash.js";
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from "@/app/common/utils/jwt.js";
import { generateOtp } from "@/app/common/utils/otp.js";
import {
  redisConsumeOAuthState,
  redisIsOtpOnCooldown,
  redisRevokeToken,
  redisStoreOAuthState,
  redisStoreOtp,
  redisVerifyAndConsumeOtp,
} from "@/app/common/utils/redis.js";
import User from "@/app/db/Model/user.model.js";
import userRepository from "@/app/db/repository/user.repository.js";
import { removeAllDeviceTokensService } from "@/app/module/notification/device-token.service.js";
import type {
  changePasswordInput,
  forgotPasswordInput,
  googleIdTokenInput,
  resendVerificationInput,
  resetPasswordInput,
  userLogin,
  userRegister,
  verifyEmailInput,
} from "@/app/module/auth/auth.zod.js";
import {
  sendPasswordResetEmail,
  sendVerificationEmail,
} from "@/app/service/email/email.service.js";
import {
  GOOGLE_CALLBACK_URL,
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
} from "@/config/env.config.js";
import { randomBytes } from "node:crypto";

const EMAIL_VERIFY_TTL_SECONDS = 15 * 60;
const PASSWORD_RESET_TTL_SECONDS = 10 * 60;
const OTP_COOLDOWN_SECONDS = 60;

interface GoogleUserProfile {
  sub: string;
  email: string;
  email_verified?: boolean | string;
  given_name?: string;
  family_name?: string;
  picture?: string;
}

const sanitizeGoogleName = (raw: string | undefined, fallback: string): string => {
  const lettersOnly = (raw ?? "").replace(/[^A-Za-z]/g, "");
  if (lettersOnly.length >= 3) {
    return lettersOnly.slice(0, 20);
  }
  return fallback;
};

const generateUniqueUsername = async (email: string): Promise<string> => {
  const base = email
    .split("@")[0]!
    .replace(/[^a-zA-Z0-9_]/g, "_")
    .slice(0, 20);
  const normalizedBase = base.length >= 3 ? base : `user_${base}`;

  if (!(await userRepository.exists({ username: normalizedBase }))) {
    return normalizedBase;
  }

  for (let i = 0; i < 5; i++) {
    const suffix = randomBytes(3).toString("hex");
    const candidate = `${normalizedBase.slice(0, 23)}_${suffix}`;
    if (!(await userRepository.exists({ username: candidate }))) {
      return candidate;
    }
  }

  return `user_${randomBytes(6).toString("hex")}`;
};

const assertAccountAccessible = (user: {
  role: Role;
  isActive: boolean;
}): void => {
  if (user.role === Role.BAN) {
    throw new ForbiddenError(
      "Account has been suspended",
      ErrorCode.ACCOUNT_SUSPENDED,
    );
  }
  if (!user.isActive) {
    throw new ForbiddenError(
      "Account is inactive",
      ErrorCode.ACCOUNT_INACTIVE,
    );
  }
};

export const registerService = async (body: userRegister) => {
  const { email, username, password } = body;

  await userRepository.ensureAvailable("email", email);
  await userRepository.ensureAvailable("username", username);

  const hashedPassword = await hash(password);

  const newUser = await userRepository.create({
    ...body,
    password: hashedPassword,
    authProvider: AuthProvider.LOCAL,
    isEmailVerified: false,
  });

  const otp = generateOtp();
  await redisStoreOtp(
    "email-verify",
    email,
    otp,
    EMAIL_VERIFY_TTL_SECONDS,
    OTP_COOLDOWN_SECONDS,
  );
  await sendVerificationEmail(email, otp, newUser.firstName);

  return {
    newUser,
  };
};

export const verifyEmailService = async (body: verifyEmailInput) => {
  const { email, otp } = body;

  const user = await userRepository.findByEmail(email);

  if (!user) {
    throw new NotFoundError("User not found", ErrorCode.USER_NOT_FOUND);
  }

  if (user.isEmailVerified) {
    throw new ConflictError(
      "Email is already verified",
      ErrorCode.AUTH_EMAIL_ALREADY_VERIFIED,
    );
  }

  const status = await redisVerifyAndConsumeOtp("email-verify", email, otp);

  if (status === "expired") {
    throw new UnauthorizedError(
      "Verification code has expired",
      ErrorCode.AUTH_OTP_EXPIRED,
    );
  }

  if (status === "invalid") {
    throw new UnauthorizedError(
      "Invalid verification code",
      ErrorCode.AUTH_OTP_INVALID,
    );
  }

  const verifiedUser = await userRepository.updateById(user.id, {
    isEmailVerified: true,
  });

  if (!verifiedUser) {
    throw new NotFoundError("User not found", ErrorCode.USER_NOT_FOUND);
  }

  const accessToken = generateAccessToken(verifiedUser);
  const refreshToken = generateRefreshToken(verifiedUser);

  return {
    user: verifiedUser,
    accessToken,
    refreshToken,
  };
};

export const resendVerificationService = async (
  body: resendVerificationInput,
): Promise<void> => {
  const { email } = body;
  const user = await userRepository.findByEmail(email);

  if (!user || !user.isActive) {
    return;
  }

  if (user.isEmailVerified) {
    throw new ConflictError(
      "Email is already verified",
      ErrorCode.AUTH_EMAIL_ALREADY_VERIFIED,
    );
  }

  if (await redisIsOtpOnCooldown("email-verify", email)) {
    throw new RateLimitError(
      "Please wait before requesting another verification code",
    );
  }

  const otp = generateOtp();
  await redisStoreOtp(
    "email-verify",
    email,
    otp,
    EMAIL_VERIFY_TTL_SECONDS,
    OTP_COOLDOWN_SECONDS,
  );
  await sendVerificationEmail(email, otp, user.firstName);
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

  if (!user || !user.password) {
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

  assertAccountAccessible(user);

  if (!user.isEmailVerified) {
    throw new ForbiddenError(
      "Please verify your email before logging in",
      ErrorCode.AUTH_EMAIL_NOT_VERIFIED,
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

  await removeAllDeviceTokensService(userId);
};

export const refreshTokenService = async (token: string) => {
  const payload = verifyRefreshToken(token);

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

  assertAccountAccessible(user);

  if (payload.tokenVersion !== user.tokenVersion) {
    await userRepository.incrementTokenVersion(user.id);
    throw new UnauthorizedError(
      "Refresh token reuse detected",
      ErrorCode.AUTH_REFRESH_TOKEN_REUSED,
    );
  }

  const updatedTokenUser = await userRepository.incrementTokenVersion(
    user.id,
    payload.tokenVersion,
  );

  if (!updatedTokenUser) {
    throw new UnauthorizedError(
      "Refresh token has already been used",
      ErrorCode.AUTH_REFRESH_TOKEN_REUSED,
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

export const forgotPasswordService = async (
  body: forgotPasswordInput,
): Promise<void> => {
  const { email } = body;
  const user = await userRepository.findByEmail(email);

  if (!user || !user.isActive || user.role === Role.BAN) {
    return;
  }

  if (await redisIsOtpOnCooldown("password-reset", email)) {
    throw new RateLimitError(
      "Please wait before requesting another password reset code",
    );
  }

  const otp = generateOtp();
  await redisStoreOtp(
    "password-reset",
    email,
    otp,
    PASSWORD_RESET_TTL_SECONDS,
    OTP_COOLDOWN_SECONDS,
  );
  await sendPasswordResetEmail(email, otp, user.firstName);
};

export const resetPasswordService = async (
  body: resetPasswordInput,
): Promise<void> => {
  const { email, otp, newPassword } = body;
  const user = await userRepository.findByEmail(email);

  if (!user) {
    throw new UnauthorizedError(
      "Invalid or expired password reset code",
      ErrorCode.AUTH_OTP_INVALID,
    );
  }

  const status = await redisVerifyAndConsumeOtp("password-reset", email, otp);

  if (status === "expired") {
    throw new UnauthorizedError(
      "Password reset code has expired",
      ErrorCode.AUTH_OTP_EXPIRED,
    );
  }

  if (status === "invalid") {
    throw new UnauthorizedError(
      "Invalid password reset code",
      ErrorCode.AUTH_OTP_INVALID,
    );
  }

  const hashedPassword = await hash(newPassword);
  await userRepository.updatePassword(user.id, hashedPassword);
};

export const changePasswordService = async (
  userId: string,
  body: changePasswordInput,
): Promise<void> => {
  const user = await User.findById(userId).select("+password");

  if (!user) {
    throw new NotFoundError("User not found", ErrorCode.USER_NOT_FOUND);
  }

  if (!user.password) {
    throw new BadRequestError(
      "Password login is not configured for this account",
    );
  }

  const isCurrentValid = await verifyHash(user.password, body.currentPassword);
  if (!isCurrentValid) {
    throw new UnauthorizedError(
      "Current password is incorrect",
      ErrorCode.AUTH_INVALID_CREDENTIALS,
    );
  }

  const hashedPassword = await hash(body.newPassword);
  await userRepository.updatePassword(userId, hashedPassword);
};

const ensureGoogleConfig = (requireSecret: boolean = true) => {
  if (
    !GOOGLE_CLIENT_ID ||
    (requireSecret && (!GOOGLE_CLIENT_SECRET || !GOOGLE_CALLBACK_URL))
  ) {
    throw new AppError(
      "Google OAuth is not configured",
      HttpStatus.SERVICE_UNAVAILABLE,
      ErrorCode.SERVICE_UNAVAILABLE,
    );
  }
};

const findOrCreateGoogleUser = async (
  profile: GoogleUserProfile,
  issueRefreshToken: boolean = true,
) => {
  const email = profile.email.trim().toLowerCase();
  let user = await userRepository.findByGoogleId(profile.sub);

  if (!user) {
    user = await userRepository.findByEmail(email);
    if (user) {
      user = await userRepository.updateById(user.id, {
        googleId: profile.sub,
        isEmailVerified: true,
        ...(profile.picture && !user.avatar ? { avatar: profile.picture } : {}),
      });
    } else {
      const username = await generateUniqueUsername(email);
      user = await userRepository.create({
        firstName: sanitizeGoogleName(profile.given_name, "User"),
        lastName: sanitizeGoogleName(profile.family_name, "Account"),
        username,
        email,
        authProvider: AuthProvider.GOOGLE,
        googleId: profile.sub,
        isEmailVerified: true,
        avatar: profile.picture ?? "",
      });
    }
  }

  if (!user) {
    throw new NotFoundError("User not found", ErrorCode.USER_NOT_FOUND);
  }

  assertAccountAccessible(user);

  const updatedUser = await userRepository.incrementTokenVersion(user.id);
  if (!updatedUser) {
    throw new NotFoundError("User not found", ErrorCode.USER_NOT_FOUND);
  }

  const accessToken = generateAccessToken(updatedUser);
  const refreshToken = issueRefreshToken
    ? generateRefreshToken(updatedUser)
    : undefined;

  return {
    user: updatedUser,
    accessToken,
    refreshToken,
  };
};

export const getGoogleAuthUrlService = async (): Promise<string> => {
  ensureGoogleConfig(true);

  const state = randomBytes(24).toString("hex");
  await redisStoreOAuthState(state, 300);

  const params = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID!,
    redirect_uri: GOOGLE_CALLBACK_URL!,
    response_type: "code",
    scope: "openid email profile",
    state,
    access_type: "offline",
    prompt: "select_account",
  });

  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
};

export const googleCallbackService = async (code: string, state: string) => {
  ensureGoogleConfig(true);

  const isValidState = await redisConsumeOAuthState(state);
  if (!isValidState) {
    throw new UnauthorizedError(
      "Invalid or expired OAuth state",
      ErrorCode.AUTH_OAUTH_ERROR,
    );
  }

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: GOOGLE_CLIENT_ID!,
      client_secret: GOOGLE_CLIENT_SECRET!,
      redirect_uri: GOOGLE_CALLBACK_URL!,
      grant_type: "authorization_code",
    }),
  });

  if (!tokenRes.ok) {
    throw new UnauthorizedError(
      "Failed to exchange Google authorization code",
      ErrorCode.AUTH_OAUTH_ERROR,
    );
  }

  const tokenData = (await tokenRes.json()) as { access_token?: string };
  if (!tokenData.access_token) {
    throw new UnauthorizedError(
      "Google access token missing",
      ErrorCode.AUTH_OAUTH_ERROR,
    );
  }

  const profileRes = await fetch(
    "https://www.googleapis.com/oauth2/v3/userinfo",
    {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    },
  );

  if (!profileRes.ok) {
    throw new UnauthorizedError(
      "Failed to fetch Google user profile",
      ErrorCode.AUTH_OAUTH_ERROR,
    );
  }

  const profile = (await profileRes.json()) as GoogleUserProfile;
  if (!profile.sub || !profile.email || !profile.email_verified) {
    throw new UnauthorizedError(
      "Google account email is not verified",
      ErrorCode.AUTH_OAUTH_ERROR,
    );
  }

  return findOrCreateGoogleUser(profile, true);
};

export const googleIdTokenService = async (body: googleIdTokenInput) => {
  ensureGoogleConfig(false);

  const res = await fetch(
    `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(body.idToken)}`,
  );

  if (!res.ok) {
    throw new UnauthorizedError(
      "Invalid Google ID token",
      ErrorCode.AUTH_OAUTH_ERROR,
    );
  }

  const payload = (await res.json()) as GoogleUserProfile & { aud?: string };
  if (
    payload.aud !== GOOGLE_CLIENT_ID ||
    !payload.sub ||
    !payload.email ||
    (payload.email_verified !== true && payload.email_verified !== "true")
  ) {
    throw new UnauthorizedError(
      "Invalid Google ID token",
      ErrorCode.AUTH_OAUTH_ERROR,
    );
  }

  return findOrCreateGoogleUser(payload, body.rememberMe);
};
