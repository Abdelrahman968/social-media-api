import { ErrorCode, HttpStatus } from "@/app/common/constants/error-codes.js";
import { AppError } from "@/app/common/errors/app-error.js";
import { checkDBConnection } from "@/app/db/mongoose.db.js";

export const checkConnection = async (): Promise<boolean> => {
  try {
    const isConnected = await checkDBConnection();

    if (!isConnected) {
      throw new AppError(
        "Failed to connect to database",
        HttpStatus.SERVICE_UNAVAILABLE,
        ErrorCode.DATABASE_ERROR,
        [],
        true,
      );
    }

    return true;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    throw new AppError(
      "Failed to check database connection",
      500,
      "An unexpected error occurred",
    );
  }
};
