import { authenticate } from "@/app/common/middleware/security/authenticate.middleware.js";
import {
  validateBody,
  validateParams,
  validateQuery,
} from "@/app/common/middleware/zod/validate.middleware.js";
import * as notificationController from "@/app/module/notification/notification.controller.js";
import {
  deviceTokenBodySchema,
  notificationIdParamSchema,
  notificationsQuerySchema,
} from "@/app/module/notification/notification.zod.js";
import { Router } from "express";

const notificationRouter = Router();

notificationRouter.post(
  "/devices",
  authenticate,
  validateBody(deviceTokenBodySchema),
  notificationController.registerDeviceTokenController,
);
notificationRouter.delete(
  "/devices",
  authenticate,
  validateBody(deviceTokenBodySchema),
  notificationController.unregisterDeviceTokenController,
);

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
