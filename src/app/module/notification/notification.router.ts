import { authenticate } from "@/app/common/middleware/security/authenticate.middleware.js";
import {
  validateParams,
  validateQuery,
} from "@/app/common/middleware/zod/validate.middleware.js";
import * as notificationController from "@/app/module/notification/notification.controller.js";
import {
  notificationIdParamSchema,
  notificationsQuerySchema,
} from "@/app/module/notification/notification.zod.js";
import { Router } from "express";

const notificationRouter = Router();

notificationRouter.get(
  "/",
  authenticate,
  validateQuery(notificationsQuerySchema),
  notificationController.getNotificationsController,
);
notificationRouter.patch(
  "/read-all",
  authenticate,
  notificationController.markAllNotificationsAsReadController,
);
notificationRouter.patch(
  "/:notificationId/read",
  authenticate,
  validateParams(notificationIdParamSchema),
  notificationController.markNotificationAsReadController,
);
notificationRouter.delete(
  "/:notificationId",
  authenticate,
  validateParams(notificationIdParamSchema),
  notificationController.deleteNotificationController,
);

export default notificationRouter;
