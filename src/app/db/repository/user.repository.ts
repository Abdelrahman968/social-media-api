import User from "@/app/db/Model/user.model.js";
import BaseRepo from "@/app/db/repository/base.repository.js";
import type { IUser } from "@/app/common/types/user.types.js";
import { AppError } from "@/app/common/errors/app-error.js";
import { ErrorCode, HttpStatus } from "@/app/common/constants/error-codes.js";

class UserRepo extends BaseRepo<IUser> {
  constructor() {
    super(User);
  }

  findByEmail(email: string) {
    return this.model.findOne({ email });
  }

  findByUsername(username: string) {
    return this.model.findOne({ username });
  }

  async ensureAvailable(field: "email" | "username" = "email", value: string) {
    const exists = await this.exists({
      [field]: value.trim().toLowerCase(),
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
    const exists = await this.exists({
      [field]: value.trim().toLowerCase(),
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
    const field = identifier.includes("@") ? "email" : "username";

    if (password) {
      return this.model
        .findOne({
          [field]: identifier.trim().toLowerCase(),
        })
        .select("password");
    }

    return this.model
      .findOne({
        [field]: identifier.trim().toLowerCase(),
      })
      .select("-password");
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
}

export default new UserRepo();
