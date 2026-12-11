import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, "Invalid post ID format");

const contentSchema = z
  .string()
  .trim()
  .min(1, "Post content is required")
  .max(5000, "Post content must be at most 5000 characters");

export const createPostSchema = z.object({ content: contentSchema });

export const updatePostSchema = z.object({ content: contentSchema });

export const postIdParamSchema = z.object({ postId: objectIdSchema });

export type CreatePostInput = z.output<typeof createPostSchema>;
export type UpdatePostInput = z.output<typeof updatePostSchema>;
