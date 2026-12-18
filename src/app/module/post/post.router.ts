import { authenticate } from "@/app/common/middleware/security/authenticate.middleware.js";
import {
  validateBody,
  validateParams,
  validateQuery,
} from "@/app/common/middleware/zod/validate.middleware.js";
import * as postController from "@/app/module/post/post.controller.js";
import {
  createPostSchema,
  postIdParamSchema,
  updatePostSchema,
} from "@/app/module/post/post.zod.js";
import * as commentController from "@/app/module/comment/comment.controller.js";
import {
  commentsQuerySchema,
  createCommentSchema,
  postIdParamSchema as commentPostIdParamSchema,
} from "@/app/module/comment/comment.zod.js";
import { Router } from "express";

const postRouter = Router();

postRouter.post(
  "/",
  authenticate,
  validateBody(createPostSchema),
  postController.createPostController,
);
postRouter.get("/me", authenticate, postController.getMyPostsController);
postRouter.get(
  "/:postId",
  authenticate,
  validateParams(postIdParamSchema),
  postController.getPostController,
);
postRouter.patch(
  "/:postId",
  authenticate,
  validateParams(postIdParamSchema),
  validateBody(updatePostSchema),
  postController.updatePostController,
);
postRouter.delete(
  "/:postId",
  authenticate,
  validateParams(postIdParamSchema),
  postController.deletePostController,
);

postRouter.post(
  "/:postId/comments",
  authenticate,
  validateParams(commentPostIdParamSchema),
  validateBody(createCommentSchema),
  commentController.createCommentController,
);
postRouter.get(
  "/:postId/comments",
  authenticate,
  validateParams(commentPostIdParamSchema),
  validateQuery(commentsQuerySchema),
  commentController.getPostCommentsController,
);

export default postRouter;
