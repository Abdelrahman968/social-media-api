import { redisExists, redisSet } from "@/app/service/redis/redis.service.js";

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
