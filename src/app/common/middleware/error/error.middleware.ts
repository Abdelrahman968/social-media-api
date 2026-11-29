import { ErrorCode, HttpStatus } from "@/app/common/constants/error-codes.js";
import { AppError } from "@/app/common/errors/app-error.js";
import type {
  ApiErrorDetail,
  ApiResponseError,
} from "@/app/common/types/api-response.js";
import { logger } from "@/app/common/utils/logger.js";
import { NODE_ENV } from "@/config/env.config.js";
import type {
  ErrorRequestHandler,
  NextFunction,
  Request,
  Response,
} from "express";
import { ZodError } from "zod";

export const errorHandler: ErrorRequestHandler = (
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  const requestId = req.requestId;

  // Handle Known AppError
  if (err instanceof AppError) {
    const errorResponse: ApiResponseError = {
      success: false,
      error: {
        code: err.errorCode,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    };

    if (err.statusCode >= 500) {
      logger.error(
        { err, requestId, path: req.path },
        `Server Error ${err.message}`,
      );
    } else {
      logger.warn(
        { err, requestId, path: req.path },
        `Client error: ${err.message}`,
      );
    }
    res.status(err.statusCode).json(errorResponse);
    return;
  }

  // Handle Zod Validation Errors
  if (err instanceof ZodError) {
    const details: ApiErrorDetail[] = err.issues.map((issue) => {
      return {
        field: issue.path.join("."),
        message: issue.message,
        code: issue.code,
      };
    });

    const errorResponse: ApiResponseError = {
      success: false,
      error: {
        code: ErrorCode.VALIDATION_ERROR,
        message: "Request validation failed",
        details,
      },
    };
    logger.warn({ details, requestId, path: req.path }, "Validation failure");
    res.status(HttpStatus.UNPROCESSABLE_ENTITY).json(errorResponse);
    return;
  }

  // Fallback for Unhandled / Unknown Errors
  logger.error(
    { err, requestId, path: req.path },
    `Unhandled exception: ${err.message}`,
  );

  const fallbackResponse: ApiResponseError = {
    success: false,
    error: {
      code: ErrorCode.INTERNAL_SERVER_ERROR,
      message:
        NODE_ENV === "production"
          ? "An unexpected error occurred. Please try again later."
          : err.message,
    },
  };

  res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(fallbackResponse);
};
