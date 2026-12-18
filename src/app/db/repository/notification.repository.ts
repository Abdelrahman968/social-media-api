import type { INotification } from "@/app/common/types/notification.types.js";
import Notification from "@/app/db/Model/notification.model.js";
import BaseRepo from "@/app/db/repository/base.repository.js";
import type { ClientSession } from "mongoose";

const SENDER_FIELDS = "firstName lastName username avatar";

class NotificationRepo extends BaseRepo<INotification> {
  constructor() {
    super(Notification);
  }

  async findByRecipient(
    recipientId: string,
    page: number = 1,
    limit: number = 10,
  ) {
    const filter = { recipient: recipientId };
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.model
        .find(filter)
        .populate("sender", SENDER_FIELDS)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      this.model.countDocuments(filter),
    ]);

    return { items, total };
  }

  countUnread(recipientId: string) {
    return this.model.countDocuments({ recipient: recipientId, isRead: false });
  }

  markAsRead(notificationId: string, recipientId: string) {
    return this.model.findOneAndUpdate(
      { _id: notificationId, recipient: recipientId },
      { $set: { isRead: true } },
      { new: true },
    );
  }

  markAllAsRead(recipientId: string) {
    return this.model.updateMany(
      { recipient: recipientId, isRead: false },
      { $set: { isRead: true } },
    );
  }

  deleteForRecipient(notificationId: string, recipientId: string) {
    return this.model.findOneAndDelete({
      _id: notificationId,
      recipient: recipientId,
    });
  }

  deleteByTargets(targetIds: string[], session?: ClientSession | null) {
    if (targetIds.length === 0) {
      return Promise.resolve({ deletedCount: 0 });
    }

    return this.model.deleteMany(
      { target: { $in: targetIds } },
      session ? { session } : {},
    );
  }
}

export default new NotificationRepo();
