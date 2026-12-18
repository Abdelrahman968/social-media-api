import type { IComment } from "@/app/common/types/post.types.js";
import mongoose, { Schema } from "mongoose";

const commentSchema = new Schema<IComment>(
  {
    content: {
      type: String,
      required: [true, "Comment content is required"],
      trim: true,
      maxlength: [2000, "Comment content must be at most 2000 characters"],
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    post: {
      type: Schema.Types.ObjectId,
      ref: "Post",
      required: true,
      index: true,
    },
    parent: {
      type: Schema.Types.ObjectId,
      ref: "Comment",
      default: null,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        const { _id, __v, ...comment } = ret;
        return { id: _id.toString(), ...comment };
      },
    },
    toObject: {
      transform: (_doc, ret) => {
        const { _id, __v, ...comment } = ret;
        return { id: _id.toString(), ...comment };
      },
    },
  },
);

commentSchema.index({ post: 1, parent: 1, createdAt: -1 });
commentSchema.index({ parent: 1, createdAt: 1 });

const Comment = mongoose.model<IComment>("Comment", commentSchema);

export default Comment;
