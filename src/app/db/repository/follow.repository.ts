import { FollowStatus, type IFollow } from "@/app/common/types/user.types.js";
import Follow from "@/app/db/Model/follow.model.js";
import BaseRepo from "@/app/db/repository/base.repository.js";

const PUBLIC_USER_FIELDS =
  "firstName lastName username avatar bio isPrivate followersCount followingCount";

class FollowRepo extends BaseRepo<IFollow> {
  constructor() {
    super(Follow);
  }

  findRelation(followerId: string, followingId: string) {
    return this.model.findOne({
      follower: followerId,
      following: followingId,
    });
  }

  async isFollowing(followerId: string, followingId: string): Promise<boolean> {
    return this.exists({
      follower: followerId,
      following: followingId,
      status: FollowStatus.ACCEPTED,
    });
  }

  async findFollowers(
    userId: string,
    status: FollowStatus,
    page: number = 1,
    limit: number = 10,
  ) {
    const filter = { following: userId, status };
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.model
        .find(filter)
        .populate("follower", PUBLIC_USER_FIELDS)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      this.model.countDocuments(filter),
    ]);

    return { items, total };
  }

  async findFollowing(
    userId: string,
    status: FollowStatus,
    page: number = 1,
    limit: number = 10,
  ) {
    const filter = { follower: userId, status };
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.model
        .find(filter)
        .populate("following", PUBLIC_USER_FIELDS)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      this.model.countDocuments(filter),
    ]);

    return { items, total };
  }

  async findRelatedUserIds(followerId: string): Promise<string[]> {
    const docs = await this.model
      .find({ follower: followerId })
      .select("following")
      .lean();

    return docs.map((doc) => doc.following.toString());
  }

  async deleteRelation(followerId: string, followingId: string) {
    return this.model.findOneAndDelete({
      follower: followerId,
      following: followingId,
    });
  }

  async findPendingRequestsForUser(userId: string) {
    return this.model
      .find({
        following: userId,
        status: FollowStatus.PENDING,
      })
      .select("follower")
      .lean();
  }

  async acceptAllPendingForUser(userId: string) {
    return this.model.updateMany(
      { following: userId, status: FollowStatus.PENDING },
      { $set: { status: FollowStatus.ACCEPTED } },
    );
  }
}

export default new FollowRepo();
