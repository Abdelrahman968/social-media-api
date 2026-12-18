import type { Types } from "mongoose";

export enum NotificationType {
  COMMENT = "comment",
  REPLY = "reply",
}

export interface INotification {
  recipient: Types.ObjectId | string;
  sender: Types.ObjectId | string;
  type: NotificationType;
  target: Types.ObjectId | string;
  isRead: boolean;
}
