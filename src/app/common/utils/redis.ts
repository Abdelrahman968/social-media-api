import {
  redisDel,
  redisExists,
  redisGet,
  redisIncr,
  redisExpire,
  redisSet,
} from "@/app/service/redis/redis.service.js";
import { compareOtpHash, hashOtp } from "@/app/common/utils/otp.js";

export type OtpPurpose = "email-verify" | "password-reset";

const MAX_OTP_ATTEMPTS = 5;

const otpKey = (purpose: OtpPurpose, email: string) =>
  `otp:${purpose}:${email.toLowerCase()}`;

const otpAttemptsKey = (purpose: OtpPurpose, email: string) =>
  `otp:attempts:${purpose}:${email.toLowerCase()}`;

const otpCooldownKey = (purpose: OtpPurpose, email: string) =>
  `otp:cooldown:${purpose}:${email.toLowerCase()}`;

export const redisRevokeToken = async (
  jti: string,
  exp: number,
): Promise<void> => {
  const ttl = exp - Math.floor(Date.now() / 1000);

  if (ttl <= 0) return;

  await redisSet(`revoked:access:${jti}`, "1", ttl);
};

export const redisIsTokenRevoked = async (jti: string): Promise<boolean> => {
  return (await redisExists(`revoked:access:${jti}`)) > 0;
};

export const redisStoreOtp = async (
  purpose: OtpPurpose,
  email: string,
  otp: string,
  ttlSeconds: number,
  cooldownSeconds: number = 60,
): Promise<void> => {
  await Promise.all([
    redisSet(otpKey(purpose, email), hashOtp(otp), ttlSeconds),
    redisDel(otpAttemptsKey(purpose, email)),
    redisSet(otpCooldownKey(purpose, email), "1", cooldownSeconds),
  ]);
};

export const redisIsOtpOnCooldown = async (
  purpose: OtpPurpose,
  email: string,
): Promise<boolean> => {
  return (await redisExists(otpCooldownKey(purpose, email))) > 0;
};

export const redisVerifyAndConsumeOtp = async (
  purpose: OtpPurpose,
  email: string,
  otp: string,
): Promise<"valid" | "expired" | "invalid"> => {
  const key = otpKey(purpose, email);
  const attemptsKey = otpAttemptsKey(purpose, email);

  const storedHash = await redisGet(key);
  if (!storedHash) {
    return "expired";
  }

  if (!compareOtpHash(otp, storedHash)) {
    const attempts = await redisIncr(attemptsKey);
    if (attempts === 1) {
      await redisExpire(attemptsKey, 900);
    }
    if (attempts >= MAX_OTP_ATTEMPTS) {
      await Promise.all([redisDel(key), redisDel(attemptsKey)]);
    }
    return "invalid";
  }

  await Promise.all([redisDel(key), redisDel(attemptsKey)]);
  return "valid";
};

export const redisStoreOAuthState = async (
  state: string,
  ttlSeconds: number = 300,
): Promise<void> => {
  await redisSet(`oauth:state:${state}`, "1", ttlSeconds);
};

export const redisConsumeOAuthState = async (
  state: string,
): Promise<boolean> => {
  const key = `oauth:state:${state}`;
  const exists = await redisExists(key);
  if (exists === 0) {
    return false;
  }
  await redisDel(key);
  return true;
};
