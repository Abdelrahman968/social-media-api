import {
  authenticate,
  optionalAuthenticate,
} from "@/app/common/middleware/security/authenticate.middleware.js";
import {
  validateBody,
  validateParams,
  validateQuery,
} from "@/app/common/middleware/zod/validate.middleware.js";
import * as userController from "@/app/module/user/user.controller.js";
import {
  followerIdParamSchema,
  paginationQuerySchema,
  profileIdentifierParamSchema,
  searchUsersQuerySchema,
  suggestionsQuerySchema,
  updateProfileSchema,
  updateSettingsSchema,
  userIdParamSchema,
} from "@/app/module/user/user.zod.js";
import { Router } from "express";

const userRouter = Router();

// Authenticated user's own profile & settings
userRouter.get("/me", authenticate, userController.getMyProfileController);
userRouter.patch(
  "/me",
  authenticate,
  validateBody(updateProfileSchema),
  userController.updateMyProfileController,
);
userRouter.delete(
  "/me",
  authenticate,
  userController.deactivateAccountController,
);

userRouter.get(
  "/me/settings",
  authenticate,
  userController.getMySettingsController,
);
userRouter.patch(
  "/me/settings",
  authenticate,
  validateBody(updateSettingsSchema),
  userController.updateMySettingsController,
);

userRouter.get(
  "/me/follow-requests",
  authenticate,
  validateQuery(paginationQuerySchema),
  userController.getFollowRequestsController,
);
userRouter.post(
  "/me/follow-requests/:followerId/accept",
  authenticate,
  validateParams(followerIdParamSchema),
  userController.acceptFollowRequestController,
);
userRouter.delete(
  "/me/follow-requests/:followerId",
  authenticate,
  validateParams(followerIdParamSchema),
  userController.rejectFollowRequestController,
);

// Search & suggestions
userRouter.get(
  "/search",
  optionalAuthenticate,
  validateQuery(searchUsersQuerySchema),
  userController.searchUsersController,
);
userRouter.get(
  "/suggestions",
  authenticate,
  validateQuery(suggestionsQuerySchema),
  userController.getSuggestionsController,
);

// Public / other user profiles & follow actions
userRouter.get(
  "/:identifier",
  optionalAuthenticate,
  validateParams(profileIdentifierParamSchema),
  userController.getUserProfileController,
);

userRouter.post(
  "/:userId/follow",
  authenticate,
  validateParams(userIdParamSchema),
  userController.followUserController,
);
userRouter.delete(
  "/:userId/follow",
  authenticate,
  validateParams(userIdParamSchema),
  userController.unfollowUserController,
);

userRouter.get(
  "/:userId/followers",
  optionalAuthenticate,
  validateParams(userIdParamSchema),
  validateQuery(paginationQuerySchema),
  userController.getFollowersController,
);
userRouter.get(
  "/:userId/following",
  optionalAuthenticate,
  validateParams(userIdParamSchema),
  validateQuery(paginationQuerySchema),
  userController.getFollowingController,
);

export default userRouter;
