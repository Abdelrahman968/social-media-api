import { createHash, randomInt, timingSafeEqual } from "node:crypto";

export const generateOtp = (): string => {
  return randomInt(100000, 1000000).toString();
};

export const hashOtp = (otp: string): string => {
  return createHash("sha256").update(otp).digest("hex");
};

export const compareOtpHash = (otp: string, storedHash: string): boolean => {
  const candidateHash = hashOtp(otp);
  const a = Buffer.from(candidateHash, "hex");
  const b = Buffer.from(storedHash, "hex");

  if (a.length !== b.length) {
    return false;
  }

  return timingSafeEqual(a, b);
};
