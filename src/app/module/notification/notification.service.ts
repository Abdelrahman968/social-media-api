import { ErrorCode } from "@/app/common/constants/error-codes.js";
import { NotFoundError } from "@/app/common/errors/app-error.js";
import {
  NotificationType,
  type INotification,
} from "@/app/common/types/notification.types.js";
import { logger } from "@/app/common/utils/logger.js";
import deviceTokenRepository from "@/app/db/repository/device-token.repository.js";
import notificationRepository from "@/app/db/repository/notification.repository.js";
import type { NotificationsQuery } from "@/app/module/notification/notification.zod.js";
import { firebaseService } from "@/app/service/firebase/firebase.service.js";
import type { ClientSession, HydratedDocument } from "mongoose";

type NotificationForPush = Pick<
  INotification,
  "recipient" | "sender" | "type" | "target"
> & {
  id?: string;
  _id?: unknown;
};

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
): Promise<HydratedDocument<INotification> | null> => {
  if (recipientId === senderId) {
    return null;
  }

  return notificationRepository.create(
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

export const deliverNotificationPushService = async (
  notification: NotificationForPush | null,
): Promise<void> => {
  if (!notification) {
    return;
  }

  try {
    const rawId = notification.id ?? notification._id;
    const notificationId =
      typeof rawId === "string"
        ? rawId
        : rawId && typeof rawId === "object"
          ? String(rawId)
          : undefined;

    if (!notificationId) {
      return;
    }

    const recipientId = notification.recipient.toString();
    const senderId = notification.sender.toString();
    const targetId = notification.target.toString();

    if (recipientId === senderId) {
      return;
    }

    const tokens = await deviceTokenRepository.findTokensByUser(recipientId);
    if (tokens.length === 0) {
      return;
    }

    const isReply = notification.type === NotificationType.REPLY;
    const result = await firebaseService.sendMulticast({
      tokens,
      title: isReply ? "New reply" : "New comment",
      body: isReply
        ? "Someone replied to your comment."
        : "Someone commented on your post.",
      data: {
        notificationId,
        senderId,
        type: notification.type,
        targetId,
      },
    });

    if (result && result.invalidTokens.length > 0) {
      await deviceTokenRepository.deleteByTokens(result.invalidTokens);
    }
  } catch (error) {
    logger.error(
      { err: error },
      "Failed to deliver push notification; in-app notification was preserved",
    );
  }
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
