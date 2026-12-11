import type { IPost } from "@/app/common/types/post.types.js";
import mongoose, { Schema } from "mongoose";

const postSchema = new Schema<IPost>(
  {
    content: {
      type: String,
      required: [true, "Post content is required"],
      trim: true,
      maxlength: [5000, "Post content must be at most 5000 characters"],
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        const { _id, __v, ...post } = ret;
        return { id: _id.toString(), ...post };
      },
    },
    toObject: {
      transform: (_doc, ret) => {
        const { _id, __v, ...post } = ret;
        return { id: _id.toString(), ...post };
      },
    },
  },
);

const Post = mongoose.model<IPost>("Post", postSchema);

export default Post;
