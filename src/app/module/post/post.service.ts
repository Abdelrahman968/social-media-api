import { ErrorCode } from "@/app/common/constants/error-codes.js";
import {
  ForbiddenError,
  NotFoundError,
} from "@/app/common/errors/app-error.js";
import commentRepository from "@/app/db/repository/comment.repository.js";
import notificationRepository from "@/app/db/repository/notification.repository.js";
import postRepository from "@/app/db/repository/post.repository.js";
import { withTransaction } from "@/app/db/transaction.js";
import type {
  CreatePostInput,
  UpdatePostInput,
} from "@/app/module/post/post.zod.js";
import type { Types } from "mongoose";

const findPostOrFail = async (postId: string) => {
  const post = await postRepository.findById(postId);
  if (!post) {
    throw new NotFoundError("Post not found", ErrorCode.POST_NOT_FOUND);
  }
  return post;
};

const assertPostOwner = (
  postUserId: Types.ObjectId | string,
  userId: string,
): void => {
  if (postUserId.toString() !== userId) {
    throw new ForbiddenError("You are not allowed to modify this post");
  }
};

export const createPostService = (userId: string, body: CreatePostInput) =>
  postRepository.create({ ...body, user: userId });

export const getMyPostsService = (userId: string) =>
  postRepository.findByUserId(userId);

export const getPostService = (postId: string) => findPostOrFail(postId);

export const updatePostService = async (
  userId: string,
  postId: string,
  body: UpdatePostInput,
) => {
  const post = await findPostOrFail(postId);
  assertPostOwner(post.user, userId);
  return postRepository.updateById(postId, body);
};

export const deletePostService = async (
  userId: string,
  postId: string,
): Promise<void> => {
  await withTransaction(async (session) => {
    const post = await postRepository.findById(postId, session);
    if (!post) {
      throw new NotFoundError("Post not found", ErrorCode.POST_NOT_FOUND);
    }
    assertPostOwner(post.user, userId);

    const commentIds = await commentRepository.findIdsByPostId(
      postId,
      session,
    );

    await postRepository.deleteById(postId, session);
    await commentRepository.deleteByPostId(postId, session);
    await notificationRepository.deleteByTargets(commentIds, session);
  });
};
