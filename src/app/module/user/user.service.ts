import { ErrorCode, HttpStatus } from "@/app/common/constants/error-codes.js";
import {
  AppError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "@/app/common/errors/app-error.js";
import { FollowStatus, Role } from "@/app/common/types/user.types.js";
import { redisRevokeToken } from "@/app/common/utils/redis.js";
import followRepository from "@/app/db/repository/follow.repository.js";
import userRepository from "@/app/db/repository/user.repository.js";
import { removeAllDeviceTokensService } from "@/app/module/notification/device-token.service.js";
import type {
  PaginationQuery,
  SearchUsersQuery,
  UpdateProfileInput,
  UpdateSettingsInput,
} from "@/app/module/user/user.zod.js";

const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

const findActiveUserOrFail = async (userId: string) => {
  const user = await userRepository.findById(userId);
  if (!user || !user.isActive || user.role === Role.BAN) {
    throw new NotFoundError("User not found", ErrorCode.USER_NOT_FOUND);
  }
  return user;
};

const assertCanViewPrivateList = async (
  targetUserId: string,
  viewerId?: string,
) => {
  const targetUser = await findActiveUserOrFail(targetUserId);

  if (!targetUser.isPrivate || viewerId === targetUser.id) {
    return targetUser;
  }

  if (!viewerId) {
    throw new ForbiddenError(
      "This account is private",
      ErrorCode.PROFILE_PRIVATE,
    );
  }

  const isFollowing = await followRepository.isFollowing(
    viewerId,
    targetUser.id,
  );
  if (!isFollowing) {
    throw new ForbiddenError(
      "This account is private",
      ErrorCode.PROFILE_PRIVATE,
    );
  }

  return targetUser;
};

export const getMyProfileService = async (userId: string) => {
  return findActiveUserOrFail(userId);
};

export const updateMyProfileService = async (
  userId: string,
  body: UpdateProfileInput,
) => {
  await findActiveUserOrFail(userId);

  if (body.username) {
    await userRepository.ensureAvailableForUpdate(
      "username",
      body.username,
      userId,
    );
  }

  const updateData = Object.fromEntries(
    Object.entries(body).filter(([, value]) => value !== undefined),
  );

  const updatedUser = await userRepository.updateById(userId, updateData);
  if (!updatedUser) {
    throw new NotFoundError("User not found", ErrorCode.USER_NOT_FOUND);
  }

  return updatedUser;
};

export const getMySettingsService = async (userId: string) => {
  const user = await findActiveUserOrFail(userId);

  return {
    isPrivate: user.isPrivate,
    isEmailVerified: user.isEmailVerified,
    authProvider: user.authProvider,
    isActive: user.isActive,
  };
};

export const updateMySettingsService = async (
  userId: string,
  body: UpdateSettingsInput,
) => {
  const currentUser = await findActiveUserOrFail(userId);
  const wasPrivate = currentUser.isPrivate;

  const updatedUser = await userRepository.updateById(userId, {
    isPrivate: body.isPrivate,
  });

  if (!updatedUser) {
    throw new NotFoundError("User not found", ErrorCode.USER_NOT_FOUND);
  }

  // Auto-accept pending follow requests when switching from private to public
  if (wasPrivate && !body.isPrivate) {
    const pendingRequests =
      await followRepository.findPendingRequestsForUser(userId);

    if (pendingRequests.length > 0) {
      await followRepository.acceptAllPendingForUser(userId);
      await Promise.all([
        userRepository.adjustFollowCount(
          userId,
          "followersCount",
          pendingRequests.length,
        ),
        ...pendingRequests.map((req) =>
          userRepository.adjustFollowCount(
            req.follower.toString(),
            "followingCount",
            1,
          ),
        ),
      ]);
    }
  }

  return {
    isPrivate: updatedUser.isPrivate,
    isEmailVerified: updatedUser.isEmailVerified,
    authProvider: updatedUser.authProvider,
    isActive: updatedUser.isActive,
  };
};

export const deactivateAccountService = async (
  userId: string,
  jti: string,
  exp: number,
): Promise<void> => {
  await findActiveUserOrFail(userId);
  await userRepository.updateById(userId, { isActive: false });
  await userRepository.incrementTokenVersion(userId);
  await removeAllDeviceTokensService(userId);
  await redisRevokeToken(jti, exp);
};

export const getUserProfileService = async (
  identifier: string,
  viewerId?: string,
) => {
  const user = OBJECT_ID_REGEX.test(identifier)
    ? await userRepository.findById(identifier)
    : await userRepository.findByUsername(identifier);

  if (!user || !user.isActive || user.role === Role.BAN) {
    throw new NotFoundError("User not found", ErrorCode.USER_NOT_FOUND);
  }

  const isOwner = viewerId === user.id;
  const relation =
    viewerId && !isOwner
      ? await followRepository.findRelation(viewerId, user.id)
      : null;

  const isAcceptedFollower = relation?.status === FollowStatus.ACCEPTED;
  const isRestricted = user.isPrivate && !isOwner && !isAcceptedFollower;

  const baseProfile = {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    username: user.username,
    avatar: user.avatar ?? "",
    coverImage: user.coverImage ?? "",
    bio: user.bio ?? "",
    isPrivate: user.isPrivate,
    followersCount: user.followersCount,
    followingCount: user.followingCount,
    isFollowing: isAcceptedFollower,
    followStatus: relation?.status ?? null,
    isRestricted,
  };

  if (isRestricted) {
    return baseProfile;
  }

  return {
    ...baseProfile,
    gender: user.gender,
    ...(isOwner ? { email: user.email, phone: user.phone, age: user.age } : {}),
  };
};

export const searchUsersService = async (
  query: SearchUsersQuery,
  currentUserId?: string,
) => {
  const { users, total } = await userRepository.searchUsers(
    query.q,
    currentUserId,
    query.page,
    query.limit,
  );

  return {
    users,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
};

export const getSuggestionsService = async (
  currentUserId: string,
  limit: number,
) => {
  const relatedIds = await followRepository.findRelatedUserIds(currentUserId);
  const excludeIds = [currentUserId, ...relatedIds];

  return userRepository.findSuggestions(excludeIds, limit);
};

export const followUserService = async (
  followerId: string,
  targetUserId: string,
) => {
  if (followerId === targetUserId) {
    throw new AppError(
      "You cannot follow yourself",
      HttpStatus.BAD_REQUEST,
      ErrorCode.CANNOT_FOLLOW_SELF,
    );
  }

  const targetUser = await findActiveUserOrFail(targetUserId);

  const existing = await followRepository.findRelation(
    followerId,
    targetUserId,
  );

  if (existing) {
    throw new ConflictError(
      existing.status === FollowStatus.PENDING
        ? "Follow request is already pending"
        : "You are already following this user",
      ErrorCode.FOLLOW_ALREADY_EXISTS,
    );
  }

  const status = targetUser.isPrivate
    ? FollowStatus.PENDING
    : FollowStatus.ACCEPTED;

  await followRepository.create({
    follower: followerId,
    following: targetUserId,
    status,
  });

  if (status === FollowStatus.ACCEPTED) {
    await Promise.all([
      userRepository.adjustFollowCount(targetUserId, "followersCount", 1),
      userRepository.adjustFollowCount(followerId, "followingCount", 1),
    ]);
  }

  return {
    status,
    message:
      status === FollowStatus.PENDING
        ? "Follow request sent"
        : "Followed user successfully",
  };
};

export const unfollowUserService = async (
  followerId: string,
  targetUserId: string,
): Promise<void> => {
  if (followerId === targetUserId) {
    throw new AppError(
      "You cannot unfollow yourself",
      HttpStatus.BAD_REQUEST,
      ErrorCode.CANNOT_FOLLOW_SELF,
    );
  }

  const deleted = await followRepository.deleteRelation(
    followerId,
    targetUserId,
  );

  if (!deleted) {
    throw new NotFoundError(
      "Follow relationship not found",
      ErrorCode.FOLLOW_NOT_FOUND,
    );
  }

  if (deleted.status === FollowStatus.ACCEPTED) {
    await Promise.all([
      userRepository.adjustFollowCount(targetUserId, "followersCount", -1),
      userRepository.adjustFollowCount(followerId, "followingCount", -1),
    ]);
  }
};

export const getFollowRequestsService = async (
  userId: string,
  query: PaginationQuery,
) => {
  const { items, total } = await followRepository.findFollowers(
    userId,
    FollowStatus.PENDING,
    query.page,
    query.limit,
  );

  return {
    requests: items,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
};

export const acceptFollowRequestService = async (
  userId: string,
  followerId: string,
): Promise<void> => {
  const relation = await followRepository.findRelation(followerId, userId);

  if (!relation || relation.status !== FollowStatus.PENDING) {
    throw new NotFoundError(
      "Follow request not found",
      ErrorCode.FOLLOW_NOT_FOUND,
    );
  }

  relation.status = FollowStatus.ACCEPTED;
  await relation.save();

  await Promise.all([
    userRepository.adjustFollowCount(userId, "followersCount", 1),
    userRepository.adjustFollowCount(followerId, "followingCount", 1),
  ]);
};

export const rejectFollowRequestService = async (
  userId: string,
  followerId: string,
): Promise<void> => {
  const relation = await followRepository.findRelation(followerId, userId);

  if (!relation || relation.status !== FollowStatus.PENDING) {
    throw new NotFoundError(
      "Follow request not found",
      ErrorCode.FOLLOW_NOT_FOUND,
    );
  }

  await relation.deleteOne();
};

export const getFollowersService = async (
  targetUserId: string,
  viewerId: string | undefined,
  query: PaginationQuery,
) => {
  await assertCanViewPrivateList(targetUserId, viewerId);

  const { items, total } = await followRepository.findFollowers(
    targetUserId,
    FollowStatus.ACCEPTED,
    query.page,
    query.limit,
  );

  return {
    followers: items.map((item) => item.follower),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
};

export const getFollowingService = async (
  targetUserId: string,
  viewerId: string | undefined,
  query: PaginationQuery,
) => {
  await assertCanViewPrivateList(targetUserId, viewerId);

  const { items, total } = await followRepository.findFollowing(
    targetUserId,
    FollowStatus.ACCEPTED,
    query.page,
    query.limit,
  );

  return {
    following: items.map((item) => item.following),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
};
