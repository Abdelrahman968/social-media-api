import { ErrorCode } from "@/app/common/constants/error-codes.js";
import {
  ForbiddenError,
  NotFoundError,
} from "@/app/common/errors/app-error.js";
import commentRepository from "@/app/db/repository/comment.repository.js";
import postRepository from "@/app/db/repository/post.repository.js";
import type {
  CreateCommentInput,
  UpdateCommentInput,
} from "@/app/module/comment/comment.zod.js";
import type { Types } from "mongoose";

const findPostOrFail = async (postId: string) => {
  const post = await postRepository.findById(postId);
  if (!post) {
    throw new NotFoundError("Post not found", ErrorCode.POST_NOT_FOUND);
  }
  return post;
};

const findCommentOrFail = async (commentId: string) => {
  const comment = await commentRepository.findById(commentId);
  if (!comment) {
    throw new NotFoundError("Comment not found", ErrorCode.COMMENT_NOT_FOUND);
  }
  return comment;
};

const isOwner = (ownerId: Types.ObjectId | string, userId: string): boolean =>
  ownerId.toString() === userId;

export const createCommentService = async (
  userId: string,
  postId: string,
  body: CreateCommentInput,
) => {
  await findPostOrFail(postId);
  return commentRepository.create({ ...body, user: userId, post: postId });
};

export const getPostCommentsService = async (postId: string) => {
  await findPostOrFail(postId);
  return commentRepository.findByPostId(postId);
};

export const getCommentService = (commentId: string) =>
  findCommentOrFail(commentId);

export const updateCommentService = async (
  userId: string,
  commentId: string,
  body: UpdateCommentInput,
) => {
  const comment = await findCommentOrFail(commentId);
  if (!isOwner(comment.user, userId)) {
    throw new ForbiddenError("You are not allowed to modify this comment");
  }
  return commentRepository.updateById(commentId, body);
};

export const deleteCommentService = async (
  userId: string,
  commentId: string,
): Promise<void> => {
  const comment = await findCommentOrFail(commentId);
  if (isOwner(comment.user, userId)) {
    await commentRepository.deleteById(commentId);
    return;
  }

  const post = await findPostOrFail(comment.post.toString());
  if (!isOwner(post.user, userId)) {
    throw new ForbiddenError("You are not allowed to delete this comment");
  }

  await commentRepository.deleteById(commentId);
};
