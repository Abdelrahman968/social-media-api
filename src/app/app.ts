import express, { type Application } from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import {
  API_PREFIX,
  JSON_PAYLOAD_LIMIT,
  NODE_ENV,
  TRUSTED_ORIGINS,
} from "@/config/env.config.js";
import { responseFormatter } from "@/app/common/middleware/response/response-formatter.middleware.js";
import { errorHandler } from "@/app/common/middleware/error/error.middleware.js";
import { notFoundMiddleware } from "@/app/common/middleware/error/not-found.middleware.js";
import moduleRoutes from "@/app/module/index.js";
import {
  httpLoggerMiddleware,
  requestIdMiddleware,
} from "@/app/common/middleware/log/request-logger.middleware.js";

export const app: Application = express();

app.disable("x-powered-by");

app.use(helmet());

app.use(
  cors({
    origin: TRUSTED_ORIGINS,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-Request-Id",
      "Idempotency-Key",
    ],
  }),
);

app.use(express.json({ limit: JSON_PAYLOAD_LIMIT }));
app.use(cookieParser());

app.use(requestIdMiddleware);
if (NODE_ENV !== "test") {
  app.use(httpLoggerMiddleware);
}

app.use(responseFormatter);

app.get("/", (_req, res) => {
  res.redirect(API_PREFIX);
});

app.get(`${API_PREFIX}`, (_req, res) => {
  res.status(200).json({
    author: "Abdelrahman",
    message: "Social Media App API",
    date: new Date().toISOString(),
    version: "0.1.0",
    prefix: API_PREFIX,
  });
});

app.use(API_PREFIX, moduleRoutes);

app.use(errorHandler);
app.use(notFoundMiddleware);
