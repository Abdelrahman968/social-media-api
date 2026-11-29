import { ErrorCode, HttpStatus } from "@/app/common/constants/error-codes.js";
import { AppError } from "@/app/common/errors/app-error.js";
import { logger } from "@/app/common/utils/logger.js";
import { MONGO_DB_NAME, MONGO_URI } from "@/config/env.config.js";
import mongoose from "mongoose";

export const connectDB = async (): Promise<void> => {
  try {
    await mongoose.connect(MONGO_URI, {
      dbName: MONGO_DB_NAME,
    });

    if (!mongoose.connection.db) {
      throw new AppError(
        "Error connecting to database",
        HttpStatus.SERVICE_UNAVAILABLE,
        ErrorCode.DATABASE_ERROR,
        [
          {
            field: "Mongoose",
            message: "Mongo Database connection is not available",
            code: ErrorCode.DATABASE_ERROR,
            solution: "check your database URI",
          },
        ],
        true,
      );
    }

    await mongoose.connection.db?.command({ ping: 1 });
    console.log("Connected to MongoDB");
  } catch (error) {
    console.error("Failed to connect to database" + error);
    throw new AppError("Failed to connect to database", 500);
  }
};

export const checkDBConnection = async (): Promise<boolean> => {
  try {
    if (!mongoose.connection.db) {
      return false;
    }
    await mongoose.connection.db?.command({ ping: 1 });
    return true;
  } catch {
    return false;
  }
};

export const disConnectDB = async (): Promise<void> => {
  try {
    await mongoose.disconnect();
    logger.info("Disconnected from MongoDB");
  } catch (error) {
    logger.error(error);
    throw new AppError(
      "Error disconnecting from database",
      HttpStatus.SERVICE_UNAVAILABLE,
      ErrorCode.DATABASE_ERROR,
      [
        {
          field: "Mongoose",
          message: "Failed to disconnect from database",
          code: ErrorCode.DATABASE_ERROR,
        },
      ],
      true,
    );
  }
};
