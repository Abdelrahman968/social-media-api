import { ErrorCode } from "@/app/common/constants/error-codes.js";
import { NotFoundError } from "@/app/common/errors/app-error.js";
import type { NotificationType } from "@/app/common/types/notification.types.js";
import notificationRepository from "@/app/db/repository/notification.repository.js";
import type { NotificationsQuery } from "@/app/module/notification/notification.zod.js";
import type { ClientSession } from "mongoose";

export const createNotificationService = async (
  {
    recipientId,
    senderId,
    type,
    targetId,
  }: {
    recipientId: string;
    senderId: string;
    type: NotificationType;
    targetId: string;
  },
  session?: ClientSession | null,
): Promise<void> => {
  if (recipientId === senderId) {
    return;
  }

  await notificationRepository.create(
    {
      recipient: recipientId,
      sender: senderId,
      type,
      target: targetId,
      isRead: false,
    },
    session,
  );
};

export const getNotificationsService = async (
  userId: string,
  query: NotificationsQuery,
) => {
  const [{ items, total }, unreadCount] = await Promise.all([
    notificationRepository.findByRecipient(userId, query.page, query.limit),
    notificationRepository.countUnread(userId),
  ]);

  return {
    notifications: items,
    unreadCount,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
};

export const markNotificationAsReadService = async (
  userId: string,
  notificationId: string,
) => {
  const notification = await notificationRepository.markAsRead(
    notificationId,
    userId,
  );

  if (!notification) {
    throw new NotFoundError(
      "Notification not found",
      ErrorCode.NOTIFICATION_NOT_FOUND,
    );
  }

  return notification;
};

export const markAllNotificationsAsReadService = async (userId: string) => {
  const result = await notificationRepository.markAllAsRead(userId);

  return {
    updated: result.modifiedCount,
  };
};

export const deleteNotificationService = async (
  userId: string,
  notificationId: string,
): Promise<void> => {
  const deleted = await notificationRepository.deleteForRecipient(
    notificationId,
    userId,
  );

  if (!deleted) {
    throw new NotFoundError(
      "Notification not found",
      ErrorCode.NOTIFICATION_NOT_FOUND,
    );
  }
};
