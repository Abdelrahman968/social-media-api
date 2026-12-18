import { app } from "@/app/app.js";
import { logger } from "@/app/common/utils/logger.js";
import { connectDB, disConnectDB } from "@/app/db/mongoose.db.js";
import { connectRedis, disconnectRedis } from "@/app/db/redis.client.js";
import { firebaseService } from "@/app/service/firebase/firebase.service.js";
import { PORT } from "@/config/env.config.js";

const startServer = async (): Promise<void> => {
  try {
    await connectRedis();
    await connectDB();
    firebaseService.initialize();

    const server = app.listen(PORT, () => {
      logger.info(`Express Server is running on http://localhost:${PORT}`);
    });

    const shutdown = async (signal: string): Promise<void> => {
      logger.info(`${signal} received. Shutting down gracefully...`);

      server.close(async (err) => {
        if (err) {
          logger.error("Error occurred while closing the server");
          logger.error(err);

          process.exitCode = 1;
        } else {
          const results = await Promise.allSettled([
            disConnectDB(),
            disconnectRedis(),
          ]);

          results.forEach((result) => {
            if (result.status === "rejected") {
              logger.info("Shutdown error", result.reason);
            }
          });

          process.exit(
            results.some((result) => result.status === "rejected") ? 1 : 0,
          );
        }
      });
    };

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
  } catch (error) {
    logger.error("Server failed to start");
    logger.error(error);
    process.exit(1);
  }
};

startServer();
