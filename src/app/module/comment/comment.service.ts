import { ErrorCode } from "@/app/common/constants/error-codes.js";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "@/app/common/errors/app-error.js";
import {
  NotificationType,
  type INotification,
} from "@/app/common/types/notification.types.js";
import commentRepository from "@/app/db/repository/comment.repository.js";
import notificationRepository from "@/app/db/repository/notification.repository.js";
import postRepository from "@/app/db/repository/post.repository.js";
import { withTransaction } from "@/app/db/transaction.js";
import type {
  CommentsQuery,
  CreateCommentInput,
  UpdateCommentInput,
} from "@/app/module/comment/comment.zod.js";
import {
  createNotificationService,
  deliverNotificationPushService,
} from "@/app/module/notification/notification.service.js";
import type {
  ClientSession,
  HydratedDocument,
  Types,
} from "mongoose";

const findPostOrFail = async (
  postId: string,
  session?: ClientSession | null,
) => {
  const post = await postRepository.findById(postId, session);
  if (!post) {
    throw new NotFoundError("Post not found", ErrorCode.POST_NOT_FOUND);
  }
  return post;
};

const findCommentOrFail = async (
  commentId: string,
  session?: ClientSession | null,
) => {
  const comment = await commentRepository.findById(commentId, session);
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
  let notificationToDeliver: HydratedDocument<INotification> | null = null;

  const comment = await withTransaction(async (session) => {
    const post = await findPostOrFail(postId, session);
    const parentComment = body.parentId
      ? await findCommentOrFail(body.parentId, session)
      : null;

    if (parentComment) {
      if (!isOwner(parentComment.post, postId)) {
        throw new BadRequestError(
          "Reply must belong to the same post as its parent comment",
        );
      }

      if (parentComment.parent) {
        throw new BadRequestError(
          "Replies can only be added to main comments",
        );
      }

      const locked = await commentRepository.lockMainComment(
        parentComment.id,
        postId,
        session,
      );
      if (!locked) {
        throw new NotFoundError(
          "Comment not found",
          ErrorCode.COMMENT_NOT_FOUND,
        );
      }
    }

    const createdComment = await commentRepository.create(
      {
        content: body.content,
        user: userId,
        post: postId,
        parent: body.parentId ?? null,
      },
      session,
    );

    let notification: HydratedDocument<INotification> | null = null;
    let notificationCreated = false;
    try {
      notification = await createNotificationService(
        {
          recipientId: parentComment
            ? parentComment.user.toString()
            : post.user.toString(),
          senderId: userId,
          type: parentComment
            ? NotificationType.REPLY
            : NotificationType.COMMENT,
          targetId: createdComment.id,
        },
        session,
      );
      notificationCreated = notification !== null;

      if (!session && parentComment) {
        const parentStillExists = await commentRepository.existsMainComment(
          parentComment.id,
          postId,
        );
        if (!parentStillExists) {
          throw new NotFoundError(
            "Comment not found",
            ErrorCode.COMMENT_NOT_FOUND,
          );
        }
      }
    } catch (error) {
      notification = null;
      if (!session) {
        if (notificationCreated) {
          await notificationRepository.deleteByTargets([createdComment.id]);
        }
        await commentRepository.deleteById(createdComment.id);
      }
      throw error;
    }

    notificationToDeliver = notification;
    return createdComment;
  });

  await deliverNotificationPushService(notificationToDeliver);

  return comment;
};

export const getPostCommentsService = async (
  postId: string,
  query: CommentsQuery,
) => {
  await findPostOrFail(postId);

  const { items, total } = await commentRepository.findMainComments(
    postId,
    query.page,
    query.limit,
  );

  const parentIds = items.map((comment) => comment.id);
  const replies =
    parentIds.length > 0
      ? await commentRepository.findReplies(postId, parentIds)
      : [];

  const repliesByParent = new Map<string, typeof replies>();
  for (const reply of replies) {
    const parentId = reply.parent!.toString();
    const siblings = repliesByParent.get(parentId) ?? [];
    siblings.push(reply);
    repliesByParent.set(parentId, siblings);
  }

  return {
    comments: items.map((comment) => ({
      ...comment.toJSON(),
      replies: (repliesByParent.get(comment.id) ?? []).map((reply) =>
        reply.toJSON(),
      ),
    })),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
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
  await withTransaction(async (session) => {
    const comment = await findCommentOrFail(commentId, session);

    if (!isOwner(comment.user, userId)) {
      const post = await findPostOrFail(comment.post.toString(), session);
      if (!isOwner(post.user, userId)) {
        throw new ForbiddenError("You are not allowed to delete this comment");
      }
    }

    const isMainComment = !comment.parent;
    if (isMainComment) {
      await commentRepository.deleteById(commentId, session);
    }

    const targetIds = [comment.id];
    if (isMainComment) {
      targetIds.push(
        ...(await commentRepository.findReplyIds(comment.id, session)),
      );
    }

    await notificationRepository.deleteByTargets(targetIds, session);

    if (isMainComment) {
      await commentRepository.deleteReplies(comment.id, session);
    } else {
      await commentRepository.deleteById(commentId, session);
    }
  });
};
