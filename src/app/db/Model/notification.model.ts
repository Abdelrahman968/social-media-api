import {
  NotificationType,
  type INotification,
} from "@/app/common/types/notification.types.js";
import mongoose, { Schema } from "mongoose";

const notificationSchema = new Schema<INotification>(
  {
    recipient: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    sender: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      enum: Object.values(NotificationType),
      required: true,
    },
    target: {
      type: Schema.Types.ObjectId,
      ref: "Comment",
      required: true,
      index: true,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        const { _id, __v, ...notification } = ret;
        return {
          id: _id.toString(),
          ...notification,
        };
      },
    },
    toObject: {
      transform: (_doc, ret) => {
        const { _id, __v, ...notification } = ret;
        return {
          id: _id.toString(),
          ...notification,
        };
      },
    },
  },
);

notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

const Notification = mongoose.model<INotification>(
  "Notification",
  notificationSchema,
);

export default Notification;
