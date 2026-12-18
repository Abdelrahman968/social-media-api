import type { Types } from "mongoose";

export interface IPost {
  content: string;
  user: Types.ObjectId | string;
}

export interface IComment {
  content: string;
  user: Types.ObjectId | string;
  post: Types.ObjectId | string;
  parent?: Types.ObjectId | string | null;
}
