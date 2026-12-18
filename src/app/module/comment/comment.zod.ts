import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, "Invalid MongoDB ID format");

const contentSchema = z
  .string()
  .trim()
  .min(1, "Comment content is required")
  .max(2000, "Comment content must be at most 2000 characters");

export const createCommentSchema = z.object({
  content: contentSchema,
  parentId: objectIdSchema.nullish(),
});

export const updateCommentSchema = z.object({ content: contentSchema });

export const postIdParamSchema = z.object({ postId: objectIdSchema });
export const commentIdParamSchema = z.object({ commentId: objectIdSchema });

export const commentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type CreateCommentInput = z.output<typeof createCommentSchema>;
export type UpdateCommentInput = z.output<typeof updateCommentSchema>;
export type CommentsQuery = z.output<typeof commentsQuerySchema>;
