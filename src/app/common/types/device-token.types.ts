import type { Types } from "mongoose";

export interface IDeviceToken {
  user: Types.ObjectId | string;
  token: string;
}
