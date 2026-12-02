import redisClient from "@/app/db/redis.client.js";

export const redisGet = (key: string): Promise<string | null> => {
  return redisClient.get(key);
};

export const redisSet = (
  key: string,
  value: string,
  ttl?: number,
): Promise<string | null> => {
  if (ttl === undefined) {
    return redisClient.set(key, value);
  }

  return redisClient.set(key, value, {
    expiration: { type: "EX", value: ttl },
  });
};

export const redisDel = (key: string): Promise<number> => {
  return redisClient.del(key);
};

export const redisTTL = (key: string): Promise<number> => {
  return redisClient.ttl(key);
};

export const redisExpire = (key: string, expireIn: number): Promise<number> => {
  return redisClient.expire(key, expireIn);
};

export const redisExists = (key: string): Promise<number> => {
  return redisClient.exists(key);
};

export const redisIncr = (key: string): Promise<number> => {
  return redisClient.incr(key);
};
