import { envSchema } from "@/config/env.zod.js";
import { config } from "dotenv";
import { resolve } from "node:path";
import { z } from "zod";

enum Env {
  DEV = "development",
  PRODUCTION = "production",
  TEST = "test",
}

const nodeEnv = process.env.NODE_ENV ?? Env.DEV;

if (!Object.values(Env).includes(nodeEnv as Env)) {
  throw new Error(`Invalid NODE_ENV: ${nodeEnv}`);
}

const envFiles = {
  [Env.DEV]: ".env.development",
  [Env.PRODUCTION]: ".env.production",
  [Env.TEST]: ".env.test",
} satisfies Record<Env, string>;

const envFile = envFiles[nodeEnv as Env];

if (!envFile) {
  throw new Error(
    `Invalid NODE_ENV: ${nodeEnv} , Expected: development or production`,
  );
}

const result = config({ path: resolve(process.cwd(), envFile) });

if (result.error) {
  throw new Error(`Failed to load environment file: ${envFile}`, {
    cause: result.error,
  });
}

const parsedEnv = envSchema.safeParse({
  NODE_ENV: process.env.NODE_ENV,
  PORT: process.env.PORT,
  TRUSTED_ORIGINS: process.env.TRUSTED_ORIGINS,
  JSON_PAYLOAD_LIMIT: process.env.JSON_PAYLOAD_LIMIT,
  API_PREFIX: process.env.API_PREFIX,
  MONGO_URI: process.env.MONGO_URI,
  MONGO_DB_NAME: process.env.MONGO_DB_NAME,
  LOG_LEVEL: process.env.LOG_LEVEL,
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET,
  JWT_ACCESS_EXPIRES_IN: process.env.JWT_ACCESS_EXPIRES_IN,
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN,
  JWT_REFRESH_COOKIE_NAME: process.env.JWT_REFRESH_COOKIE_NAME,
  ISSUER_NAME: process.env.ISSUER_NAME,
  AUDIENCE_NAME: process.env.AUDIENCE_NAME,
  REDIS_URI: process.env.REDIS_URI,
  APP_NAME: process.env.APP_NAME,
  CLIENT_URL: process.env.CLIENT_URL,
  SMTP_HOST: process.env.SMTP_HOST,
  SMTP_PORT: process.env.SMTP_PORT,
  SMTP_USER: process.env.SMTP_USER,
  SMTP_PASS: process.env.SMTP_PASS,
  SMTP_FROM: process.env.SMTP_FROM,
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
  GOOGLE_CALLBACK_URL: process.env.GOOGLE_CALLBACK_URL,
  FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID,
  FIREBASE_CLIENT_EMAIL: process.env.FIREBASE_CLIENT_EMAIL,
  FIREBASE_PRIVATE_KEY: process.env.FIREBASE_PRIVATE_KEY,
  FIREBASE_SERVICE_ACCOUNT: process.env.FIREBASE_SERVICE_ACCOUNT,
});

if (!parsedEnv.success) {
  console.error("Invalid environment variables:");
  console.error(z.prettifyError(parsedEnv.error));

  process.exit(1);
}

export const {
  NODE_ENV,
  PORT,
  TRUSTED_ORIGINS,
  JSON_PAYLOAD_LIMIT,
  API_PREFIX,
  MONGO_URI,
  MONGO_DB_NAME,
  LOG_LEVEL,
  JWT_ACCESS_SECRET,
  JWT_ACCESS_EXPIRES_IN,
  JWT_REFRESH_SECRET,
  JWT_REFRESH_EXPIRES_IN,
  JWT_REFRESH_COOKIE_NAME,
  ISSUER_NAME,
  AUDIENCE_NAME,
  REDIS_URI,
  APP_NAME,
  CLIENT_URL,
  SMTP_HOST,
  SMTP_PORT,
  SMTP_USER,
  SMTP_PASS,
  SMTP_FROM,
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  GOOGLE_CALLBACK_URL,
  FIREBASE_PROJECT_ID,
  FIREBASE_CLIENT_EMAIL,
  FIREBASE_PRIVATE_KEY,
  FIREBASE_SERVICE_ACCOUNT,
} = parsedEnv.data;
