import User from "@/app/db/Model/user.model.js";
import BaseRepo from "@/app/db/repository/base.repository.js";
import { Role, type IUser } from "@/app/common/types/user.types.js";
import { AppError } from "@/app/common/errors/app-error.js";
import { ErrorCode, HttpStatus } from "@/app/common/constants/error-codes.js";

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

class UserRepo extends BaseRepo<IUser> {
  constructor() {
    super(User);
  }

  findByEmail(email: string) {
    return this.model.findOne({ email: email.trim().toLowerCase() });
  }

  findByUsername(username: string) {
    return this.model.findOne({ username: username.trim() });
  }

  findByGoogleId(googleId: string) {
    return this.model.findOne({ googleId });
  }

  async ensureAvailable(field: "email" | "username" = "email", value: string) {
    const normalized =
      field === "email" ? value.trim().toLowerCase() : value.trim();
    const exists = await this.exists({
      [field]:
        field === "username"
          ? new RegExp(`^${escapeRegex(normalized)}$`, "i")
          : normalized,
    });

    if (exists) {
      throw new AppError(
        `${field} has been using by another user`,
        HttpStatus.CONFLICT,
        ErrorCode.EMAIL_OR_USERNAME_TAKEN,
        [
          {
            solution: `Please try another ${field}`,
          },
        ],
        true,
      );
    }
  }

  async ensureAvailableForUpdate(
    field: "email" | "username" = "email",
    value: string,
    userId: string,
  ) {
    const normalized =
      field === "email" ? value.trim().toLowerCase() : value.trim();
    const exists = await this.exists({
      [field]:
        field === "username"
          ? new RegExp(`^${escapeRegex(normalized)}$`, "i")
          : normalized,
      _id: { $ne: userId },
    });

    if (exists) {
      throw new AppError(
        `${field} has been using by another user`,
        HttpStatus.CONFLICT,
        ErrorCode.EMAIL_OR_USERNAME_TAKEN,
        [
          {
            solution: `Please try another ${field}`,
          },
        ],
        true,
      );
    }
  }

  async findByEmailOrUsername(identifier: string, password: boolean = false) {
    const trimmed = identifier.trim();
    const isEmail = trimmed.includes("@");
    const filter = isEmail
      ? { email: trimmed.toLowerCase() }
      : { username: trimmed };

    if (password) {
      return this.model.findOne(filter).select("+password");
    }

    return this.model.findOne(filter).select("-password");
  }

  async incrementTokenVersion(userId: string, expectedVersion?: number) {
    const filter =
      expectedVersion === undefined
        ? { _id: userId }
        : { _id: userId, tokenVersion: expectedVersion };

    return this.model.findOneAndUpdate(
      filter,
      { $inc: { tokenVersion: 1 } },
      { new: true },
    );
  }

  async updatePassword(userId: string, hashedPassword: string) {
    return this.model.findByIdAndUpdate(
      userId,
      {
        $set: { password: hashedPassword },
        $inc: { tokenVersion: 1 },
      },
      { new: true },
    );
  }

  async searchUsers(
    query: string,
    excludeUserId?: string,
    page: number = 1,
    limit: number = 10,
  ) {
    const regex = new RegExp(escapeRegex(query.trim()), "i");
    const filter: Record<string, unknown> = {
      isActive: true,
      role: { $ne: Role.BAN },
      $or: [{ username: regex }, { firstName: regex }, { lastName: regex }],
    };

    if (excludeUserId) {
      filter._id = { $ne: excludeUserId };
    }

    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      this.model
        .find(filter)
        .select(
          "firstName lastName username avatar bio isPrivate followersCount followingCount",
        )
        .sort({ followersCount: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit),
      this.model.countDocuments(filter),
    ]);

    return { users, total };
  }

  async findSuggestions(excludeIds: string[], limit: number = 10) {
    return this.model
      .find({
        _id: { $nin: excludeIds },
        isActive: true,
        role: { $ne: Role.BAN },
      })
      .select(
        "firstName lastName username avatar bio isPrivate followersCount followingCount",
      )
      .sort({ followersCount: -1, createdAt: -1 })
      .limit(limit);
  }

  async adjustFollowCount(
    userId: string,
    field: "followersCount" | "followingCount",
    delta: number,
  ) {
    if (delta < 0) {
      return this.model.findOneAndUpdate(
        { _id: userId, [field]: { $gte: Math.abs(delta) } },
        { $inc: { [field]: delta } },
        { new: true },
      );
    }

    return this.model.findByIdAndUpdate(
      userId,
      { $inc: { [field]: delta } },
      { new: true },
    );
  }
}

export default new UserRepo();
