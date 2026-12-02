import { logger } from "@/app/common/utils/logger.js";
import type { NextFunction, Request, RequestHandler, Response } from "express";
import { randomUUID } from "node:crypto";
import { pinoHttp } from "pino-http";

export const requestIdMiddleware: RequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const existingId = req.headers["x-request-id"];
  const requestId = typeof existingId === "string" ? existingId : randomUUID();
  req.requestId = requestId;
  res.setHeader("x-request-id", requestId);
  next();
};

export const httpLoggerMiddleware = pinoHttp({
  logger,
  genReqId: (req) => (req as Request).requestId || randomUUID(),
  customLogLevel: (_req, res, err) => {
    if (res.statusCode >= 500 || err) return "error";
    if (res.statusCode >= 400) return "warn";
    return "info";
  },
  customSuccessMessage: (req, res) =>
    `${req.method} ${req.url} -> ${res.statusCode}`,
  customErrorMessage: (req, res, err) =>
    `${req.method} ${req.url} -> ${res.statusCode} (Error: ${err.message})`,
  serializers: {
    req: (req) => ({
      id: req.id,
      method: req.method,
      url: req.url,
      remoteAddress: req.remoteAddress,
    }),
    res: (res) => ({
      statusCode: res.statusCode,
    }),
  },
});
