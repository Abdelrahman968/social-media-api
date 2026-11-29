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
} = parsedEnv.data;
