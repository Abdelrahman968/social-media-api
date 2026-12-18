import type { IComment } from "@/app/common/types/post.types.js";
import Comment from "@/app/db/Model/comment.model.js";
import BaseRepo from "@/app/db/repository/base.repository.js";
import type { ClientSession } from "mongoose";

class CommentRepo extends BaseRepo<IComment> {
  constructor() {
    super(Comment);
  }

  findByPostId(postId: string) {
    return this.model.find({ post: postId }).sort({ createdAt: -1 });
  }

  async findMainComments(
    postId: string,
    page: number = 1,
    limit: number = 10,
  ) {
    const filter = { post: postId, parent: null };
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.model
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      this.model.countDocuments(filter),
    ]);

    return { items, total };
  }

  findReplies(postId: string, parentIds: string[]) {
    return this.model
      .find({ post: postId, parent: { $in: parentIds } })
      .sort({ createdAt: 1 });
  }

  async findReplyIds(parentId: string, session?: ClientSession | null) {
    const query = this.model.find({ parent: parentId }).select("_id").lean();
    if (session) {
      query.session(session);
    }

    const replies = await query;
    return replies.map((reply) => reply._id.toString());
  }

  async lockMainComment(
    commentId: string,
    postId: string,
    session?: ClientSession | null,
  ) {
    const result = await this.model.updateOne(
      { _id: commentId, post: postId, parent: null },
      { $inc: { __v: 1 } },
      { ...(session ? { session } : {}), timestamps: false },
    );
    return result.matchedCount === 1;
  }

  async existsMainComment(
    commentId: string,
    postId: string,
    session?: ClientSession | null,
  ) {
    const query = this.model.exists({
      _id: commentId,
      post: postId,
      parent: null,
    });
    if (session) {
      query.session(session);
    }
    return Boolean(await query);
  }

  async findIdsByPostId(postId: string, session?: ClientSession | null) {
    const query = this.model.find({ post: postId }).select("_id").lean();
    if (session) {
      query.session(session);
    }

    const comments = await query;
    return comments.map((comment) => comment._id.toString());
  }

  deleteReplies(parentId: string, session?: ClientSession | null) {
    return this.model.deleteMany(
      { parent: parentId },
      session ? { session } : {},
    );
  }

  deleteByPostId(postId: string, session?: ClientSession | null) {
    return this.model.deleteMany(
      { post: postId },
      session ? { session } : {},
    );
  }
}

export default new CommentRepo();
