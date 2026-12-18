import type { IDeviceToken } from "@/app/common/types/device-token.types.js";
import mongoose, { Schema } from "mongoose";

const deviceTokenSchema = new Schema<IDeviceToken>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    token: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        const { _id, __v, ...deviceToken } = ret;
        return {
          id: _id.toString(),
          ...deviceToken,
        };
      },
    },
    toObject: {
      transform: (_doc, ret) => {
        const { _id, __v, ...deviceToken } = ret;
        return {
          id: _id.toString(),
          ...deviceToken,
        };
      },
    },
  },
);

deviceTokenSchema.index({ token: 1 }, { unique: true });
deviceTokenSchema.index({ user: 1 });

const DeviceToken = mongoose.model<IDeviceToken>(
  "DeviceToken",
  deviceTokenSchema,
);

export default DeviceToken;
