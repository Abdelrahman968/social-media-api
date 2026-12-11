import { HttpStatus } from "@/app/common/constants/error-codes.js";
import {
  createPostService,
  deletePostService,
  getMyPostsService,
  getPostService,
  updatePostService,
} from "@/app/module/post/post.service.js";
import type { NextFunction, Request, RequestHandler, Response } from "express";

export const createPostController: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const post = await createPostService(req.user!.id, res.locals.validatedBody);
    res.status(HttpStatus.CREATED).json({ message: "Post created successfully", post });
  } catch (error) {
    next(error);
  }
};

export const getMyPostsController: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const posts = await getMyPostsService(req.user!.id);
    res.status(HttpStatus.OK).json({ posts });
  } catch (error) {
    next(error);
  }
};

export const getPostController: RequestHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const post = await getPostService(res.locals.validatedParams.postId);
    res.status(HttpStatus.OK).json({ post });
  } catch (error) {
    next(error);
  }
};

export const updatePostController: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const post = await updatePostService(
      req.user!.id,
      res.locals.validatedParams.postId,
      res.locals.validatedBody,
    );
    res.status(HttpStatus.OK).json({ message: "Post updated successfully", post });
  } catch (error) {
    next(error);
  }
};

export const deletePostController: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    await deletePostService(req.user!.id, res.locals.validatedParams.postId);
    res.status(HttpStatus.OK).json({ message: "Post deleted successfully" });
  } catch (error) {
    next(error);
  }
};
