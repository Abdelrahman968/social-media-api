import { HttpStatus } from "@/app/common/constants/error-codes.js";
import {
  deleteNotificationService,
  getNotificationsService,
  markAllNotificationsAsReadService,
  markNotificationAsReadService,
} from "@/app/module/notification/notification.service.js";
import type { NextFunction, Request, RequestHandler, Response } from "express";

export const getNotificationsController: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await getNotificationsService(
      req.user!.id,
      res.locals.validatedQuery,
    );
    res.status(HttpStatus.OK).json(result);
  } catch (error) {
    next(error);
  }
};

export const markNotificationAsReadController: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const notification = await markNotificationAsReadService(
      req.user!.id,
      res.locals.validatedParams.notificationId,
    );
    res.status(HttpStatus.OK).json({
      message: "Notification marked as read",
      notification,
    });
  } catch (error) {
    next(error);
  }
};

export const markAllNotificationsAsReadController: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await markAllNotificationsAsReadService(req.user!.id);
    res.status(HttpStatus.OK).json({
      message: "All notifications marked as read",
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteNotificationController: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    await deleteNotificationService(
      req.user!.id,
      res.locals.validatedParams.notificationId,
    );
    res.status(HttpStatus.OK).json({
      message: "Notification deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
