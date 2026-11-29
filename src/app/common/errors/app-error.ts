import {
  ErrorCode,
  HttpStatus,
  type ErrorCodeType,
  type HttpStatusCode,
} from "@/app/common/constants/error-codes.js";
import type { ApiErrorDetail } from "@/app/common/types/api-response.js";

export class AppError extends Error {
  public readonly statusCode: HttpStatusCode;
  public readonly errorCode: ErrorCodeType;
  public readonly isOperational: boolean;
  public readonly details: ApiErrorDetail[] | undefined;

  constructor(
    message: string,
    statusCode: HttpStatusCode = HttpStatus.INTERNAL_SERVER_ERROR,
    errorCode: ErrorCodeType = ErrorCode.INTERNAL_SERVER_ERROR,
    details?: ApiErrorDetail[],
    isOperational = true,
  ) {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.details = details;
    this.isOperational = isOperational;

    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
}

export class BadRequestError extends AppError {
  constructor(message: string = "Bad Request", details?: ApiErrorDetail[]) {
    super(message, HttpStatus.BAD_REQUEST, ErrorCode.BAD_REQUEST, details);
  }
}

export class ValidationError extends AppError {
  constructor(
    message: string = "Validation failed",
    details?: ApiErrorDetail[],
  ) {
    super(
      message,
      HttpStatus.UNPROCESSABLE_ENTITY,
      ErrorCode.VALIDATION_ERROR,
      details,
    );
  }
}

export class UnauthorizedError extends AppError {
  constructor(
    message = "Authentication required",
    errorCode: ErrorCodeType = ErrorCode.AUTH_UNAUTHORIZED,
  ) {
    super(message, HttpStatus.UNAUTHORIZED, errorCode);
  }
}

export class ForbiddenError extends AppError {
  constructor(
    message = "Forbidden access",
    errorCode: ErrorCodeType = ErrorCode.AUTH_FORBIDDEN,
  ) {
    super(message, HttpStatus.FORBIDDEN, errorCode);
  }
}

export class NotFoundError extends AppError {
  constructor(
    message = "Resource not found",
    errorCode: ErrorCodeType = ErrorCode.NOT_FOUND,
  ) {
    super(message, HttpStatus.NOT_FOUND, errorCode);
  }
}

export class ConflictError extends AppError {
  constructor(
    message = "Resource conflict",
    errorCode: ErrorCodeType = ErrorCode.IDEMPOTENCY_CONFLICT,
  ) {
    super(message, HttpStatus.CONFLICT, errorCode);
  }
}

export class RateLimitError extends AppError {
  constructor(message = "Too many requests, please try again later") {
    super(message, HttpStatus.TOO_MANY_REQUESTS, ErrorCode.RATE_LIMITED);
  }
}
