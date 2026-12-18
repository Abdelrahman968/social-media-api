import { HttpStatus } from "@/app/common/constants/error-codes.js";
import {
  createCommentService,
  deleteCommentService,
  getCommentService,
  getPostCommentsService,
  updateCommentService,
} from "@/app/module/comment/comment.service.js";
import type { NextFunction, Request, RequestHandler, Response } from "express";

export const createCommentController: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const comment = await createCommentService(
      req.user!.id,
      res.locals.validatedParams.postId,
      res.locals.validatedBody,
    );
    res
      .status(HttpStatus.CREATED)
      .json({ message: "Comment created successfully", comment });
  } catch (error) {
    next(error);
  }
};

export const getPostCommentsController: RequestHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await getPostCommentsService(
      res.locals.validatedParams.postId,
      res.locals.validatedQuery,
    );
    res.status(HttpStatus.OK).json(result);
  } catch (error) {
    next(error);
  }
};

export const getCommentController: RequestHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const comment = await getCommentService(res.locals.validatedParams.commentId);
    res.status(HttpStatus.OK).json({ comment });
  } catch (error) {
    next(error);
  }
};

export const updateCommentController: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const comment = await updateCommentService(
      req.user!.id,
      res.locals.validatedParams.commentId,
      res.locals.validatedBody,
    );
    res
      .status(HttpStatus.OK)
      .json({ message: "Comment updated successfully", comment });
  } catch (error) {
    next(error);
  }
};

export const deleteCommentController: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    await deleteCommentService(req.user!.id, res.locals.validatedParams.commentId);
    res.status(HttpStatus.OK).json({ message: "Comment deleted successfully" });
  } catch (error) {
    next(error);
  }
};
