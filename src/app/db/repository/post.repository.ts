import type { IPost } from "@/app/common/types/post.types.js";
import Post from "@/app/db/Model/post.model.js";
import BaseRepo from "@/app/db/repository/base.repository.js";

class PostRepo extends BaseRepo<IPost> {
  constructor() {
    super(Post);
  }

  findByUserId(userId: string) {
    return this.model.find({ user: userId }).sort({ createdAt: -1 });
  }
}

export default new PostRepo();
