import { z } from "zod";
import type { StringValue } from "ms";

const portValidator = z.coerce
  .number({
    error: (err): string => {
      if (err.code === "invalid_type") {
        return "PORT must be a number";
      }
      return "PORT must be a valid number";
    },
  })
  .int("PORT must be an integer")
  .positive("PORT must be a positive integer")
  .min(1, "PORT must be greater than 0")
  .max(65535, "PORT must be less than 65536")
  .default(3000);

const jwtExpiresInValidator = z
  .string()
  .regex(/^\d+(ms|s|m|h|d|w|y)$/, "Invalid JWT expiration format")
  .transform((value) => value as StringValue);

export const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  PORT: portValidator,
  TRUSTED_ORIGINS: z
    .string()
    .transform((value) => {
      return value
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean);
    })
    .pipe(z.array(z.string())),

  JSON_PAYLOAD_LIMIT: z.string().default("10kb"),
  API_PREFIX: z.string().default("/api/v1"),
  MONGO_URI: z.url().default("mongodb://localhost:27017/"),
  MONGO_DB_NAME: z.string().default("social-media-app-dev"),

  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug"])
    .default("info"),

  JWT_ACCESS_SECRET: z
    .string()
    .min(32, "JWT_ACCESS_SECRET must be at least 32 characters"),
  JWT_REFRESH_SECRET: z
    .string()
    .min(32, "JWT_REFRESH_SECRET must be at least 32 characters"),
  JWT_ACCESS_EXPIRES_IN: jwtExpiresInValidator.default("15m"),
  JWT_REFRESH_EXPIRES_IN: jwtExpiresInValidator.default("7d"),
  JWT_REFRESH_COOKIE_NAME: z.string().default("refreshToken"),
  ISSUER_NAME: z.string().default("social-media-api"),
  AUDIENCE_NAME: z.string().default("social-media-clients"),

  REDIS_URI: z.string().default("redis://localhost:6379"),

  // App & Client
  APP_NAME: z.string().default("Social Media App"),
  CLIENT_URL: z.string().optional(),

  // Email (SMTP)
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().optional(),

  // Google OAuth 2.0
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_CALLBACK_URL: z.string().optional(),

  // Firebase Cloud Messaging (optional)
  FIREBASE_PROJECT_ID: z.string().optional(),
  FIREBASE_CLIENT_EMAIL: z.string().optional(),
  FIREBASE_PRIVATE_KEY: z.string().optional(),
  FIREBASE_SERVICE_ACCOUNT: z.string().optional(),
});
