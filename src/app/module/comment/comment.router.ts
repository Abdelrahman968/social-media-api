import { authenticate } from "@/app/common/middleware/security/authenticate.middleware.js";
import {
  validateBody,
  validateParams,
} from "@/app/common/middleware/zod/validate.middleware.js";
import * as commentController from "@/app/module/comment/comment.controller.js";
import {
  commentIdParamSchema,
  updateCommentSchema,
} from "@/app/module/comment/comment.zod.js";
import { Router } from "express";

const commentRouter = Router();

commentRouter.get(
  "/:commentId",
  authenticate,
  validateParams(commentIdParamSchema),
  commentController.getCommentController,
);
commentRouter.patch(
  "/:commentId",
  authenticate,
  validateParams(commentIdParamSchema),
  validateBody(updateCommentSchema),
  commentController.updateCommentController,
);
commentRouter.delete(
  "/:commentId",
  authenticate,
  validateParams(commentIdParamSchema),
  commentController.deleteCommentController,
);

export default commentRouter;
