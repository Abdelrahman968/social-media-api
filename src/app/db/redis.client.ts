import { ErrorCode, HttpStatus } from "@/app/common/constants/error-codes.js";
import { AppError } from "@/app/common/errors/app-error.js";
import { logger } from "@/app/common/utils/logger.js";
import { REDIS_URI } from "@/config/env.config.js";
import { createClient } from "redis";

const redisClient = createClient({
  url: REDIS_URI,
});

redisClient.on("ready", () => {
  logger.info("Redis ready");
});

redisClient.on("reconnecting", () => {
  logger.info("Redis reconnecting...");
});

redisClient.on("error", (error) => {
  logger.error("Redis error:", error);
});

redisClient.on("end", () => {
  logger.info("Redis connection closed");
});

export const connectRedis = async () => {
  try {
    if (redisClient.isOpen) {
      return;
    }
    await redisClient.connect();
  } catch (error) {
    logger.error("Failed to connect to Redis");
    throw new AppError(
      "Failed to connect to Redis",
      HttpStatus.INTERNAL_SERVER_ERROR,
      ErrorCode.DATABASE_ERROR,
    );
  }
};

export const disconnectRedis = async () => {
  try {
    if (redisClient.isOpen) {
      await redisClient.quit();
    }
  } catch (error) {
    logger.error("Failed to disconnect Redis");
    throw new AppError(
      "Failed to disconnect Redis",
      HttpStatus.INTERNAL_SERVER_ERROR,
      ErrorCode.DATABASE_ERROR,
    );
  }
};

export const redisHealthCheck = async () => {
  try {
    await redisClient.ping();
    return true;
  } catch (error) {
    logger.error("Redis health check failed");
    return false;
  }
};

export default redisClient;
