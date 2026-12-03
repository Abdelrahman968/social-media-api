import { HttpStatus } from "@/app/common/constants/error-codes.js";
import { clearRefreshTokenCookie } from "@/app/common/utils/cookie.js";
import {
  acceptFollowRequestService,
  deactivateAccountService,
  followUserService,
  getFollowRequestsService,
  getFollowersService,
  getFollowingService,
  getMyProfileService,
  getMySettingsService,
  getSuggestionsService,
  getUserProfileService,
  rejectFollowRequestService,
  searchUsersService,
  unfollowUserService,
  updateMyProfileService,
  updateMySettingsService,
} from "@/app/module/user/user.service.js";
import type { NextFunction, Request, RequestHandler, Response } from "express";

export const getMyProfileController: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = await getMyProfileService(req.user!.id);
    res.status(HttpStatus.OK).json({ user });
  } catch (error) {
    next(error);
  }
};

export const updateMyProfileController: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = await updateMyProfileService(
      req.user!.id,
      res.locals.validatedBody,
    );
    res.status(HttpStatus.OK).json({
      message: "Profile updated successfully",
      user,
    });
  } catch (error) {
    next(error);
  }
};

export const getMySettingsController: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const settings = await getMySettingsService(req.user!.id);
    res.status(HttpStatus.OK).json({ settings });
  } catch (error) {
    next(error);
  }
};

export const updateMySettingsController: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const settings = await updateMySettingsService(
      req.user!.id,
      res.locals.validatedBody,
    );
    res.status(HttpStatus.OK).json({
      message: "Settings updated successfully",
      settings,
    });
  } catch (error) {
    next(error);
  }
};

export const deactivateAccountController: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    await deactivateAccountService(req.user!.id, req.user!.jti, req.user!.exp);
    clearRefreshTokenCookie(res);
    res.status(HttpStatus.OK).json({
      message: "Account deactivated successfully",
    });
  } catch (error) {
    next(error);
  }
};

export const searchUsersController: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await searchUsersService(
      res.locals.validatedQuery,
      req.user?.id,
    );
    res.status(HttpStatus.OK).json(result);
  } catch (error) {
    next(error);
  }
};

export const getSuggestionsController: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const users = await getSuggestionsService(
      req.user!.id,
      res.locals.validatedQuery.limit,
    );
    res.status(HttpStatus.OK).json({ users });
  } catch (error) {
    next(error);
  }
};

export const getUserProfileController: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = await getUserProfileService(
      res.locals.validatedParams.identifier,
      req.user?.id,
    );
    res.status(HttpStatus.OK).json({ user });
  } catch (error) {
    next(error);
  }
};

export const followUserController: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await followUserService(
      req.user!.id,
      res.locals.validatedParams.userId,
    );
    res.status(HttpStatus.OK).json(result);
  } catch (error) {
    next(error);
  }
};

export const unfollowUserController: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    await unfollowUserService(
      req.user!.id,
      res.locals.validatedParams.userId,
    );
    res.status(HttpStatus.OK).json({
      message: "Unfollowed user successfully",
    });
  } catch (error) {
    next(error);
  }
};

export const getFollowRequestsController: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await getFollowRequestsService(
      req.user!.id,
      res.locals.validatedQuery,
    );
    res.status(HttpStatus.OK).json(result);
  } catch (error) {
    next(error);
  }
};

export const acceptFollowRequestController: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    await acceptFollowRequestService(
      req.user!.id,
      res.locals.validatedParams.followerId,
    );
    res.status(HttpStatus.OK).json({
      message: "Follow request accepted",
    });
  } catch (error) {
    next(error);
  }
};

export const rejectFollowRequestController: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    await rejectFollowRequestService(
      req.user!.id,
      res.locals.validatedParams.followerId,
    );
    res.status(HttpStatus.OK).json({
      message: "Follow request rejected",
    });
  } catch (error) {
    next(error);
  }
};

export const getFollowersController: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await getFollowersService(
      res.locals.validatedParams.userId,
      req.user?.id,
      res.locals.validatedQuery,
    );
    res.status(HttpStatus.OK).json(result);
  } catch (error) {
    next(error);
  }
};

export const getFollowingController: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await getFollowingService(
      res.locals.validatedParams.userId,
      req.user?.id,
      res.locals.validatedQuery,
    );
    res.status(HttpStatus.OK).json(result);
  } catch (error) {
    next(error);
  }
};
