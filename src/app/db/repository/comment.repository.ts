import type { IComment } from "@/app/common/types/post.types.js";
import Comment from "@/app/db/Model/comment.model.js";
import BaseRepo from "@/app/db/repository/base.repository.js";

class CommentRepo extends BaseRepo<IComment> {
  constructor() {
    super(Comment);
  }

  findByPostId(postId: string) {
    return this.model.find({ post: postId }).sort({ createdAt: -1 });
  }

  deleteByPostId(postId: string) {
    return this.model.deleteMany({ post: postId });
  }
}

export default new CommentRepo();
