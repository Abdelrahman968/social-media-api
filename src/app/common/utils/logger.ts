import { LOG_LEVEL, NODE_ENV } from "@/config/env.config.js";
import { pino, type LoggerOptions } from "pino";

const pinoOption: LoggerOptions = {
  level: LOG_LEVEL,
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "password",
      "passwordHash",
      "refreshToken",
      "token",
      "accessToken",
      "secret",
      "req.body.password",
      "req.body.token",
    ],
    censor: "[REDACTED]",
  },
  timestamp: pino.stdTimeFunctions.isoTime,
  ...(NODE_ENV === "development"
    ? {
        transport: {
          target: "pino-pretty",
          options: {
            colorize: true,
            translateTime: "SYS:standard",
            ignore: "pid,hostname",
          },
        },
      }
    : {}),
};

export const logger = pino(pinoOption);
