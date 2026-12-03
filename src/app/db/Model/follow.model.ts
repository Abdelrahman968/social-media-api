import { FollowStatus, type IFollow } from "@/app/common/types/user.types.js";
import mongoose, { Schema } from "mongoose";

const followSchema = new Schema<IFollow>(
  {
    follower: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    following: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: Object.values(FollowStatus),
      default: FollowStatus.ACCEPTED,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        const { _id, __v, ...follow } = ret;
        return {
          id: _id.toString(),
          ...follow,
        };
      },
    },
    toObject: {
      transform: (_doc, ret) => {
        const { _id, __v, ...follow } = ret;
        return {
          id: _id.toString(),
          ...follow,
        };
      },
    },
  },
);

followSchema.index({ follower: 1, following: 1 }, { unique: true });
followSchema.index({ following: 1, status: 1 });

const Follow = mongoose.model<IFollow>("Follow", followSchema);

export default Follow;
