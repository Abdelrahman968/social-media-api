import type { IDeviceToken } from "@/app/common/types/device-token.types.js";
import DeviceToken from "@/app/db/Model/device-token.model.js";
import BaseRepo from "@/app/db/repository/base.repository.js";
import type { ClientSession } from "mongoose";

const isDuplicateKeyError = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  (error as { code?: unknown }).code === 11000;

class DeviceTokenRepo extends BaseRepo<IDeviceToken> {
  constructor() {
    super(DeviceToken);
  }

  async upsertForUser(userId: string, token: string) {
    try {
      return await this.model.findOneAndUpdate(
        { token },
        { $set: { user: userId, token } },
        { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
      );
    } catch (error) {
      if (!isDuplicateKeyError(error)) {
        throw error;
      }

      return this.model.findOneAndUpdate(
        { token },
        { $set: { user: userId, token } },
        { new: true, runValidators: true },
      );
    }
  }

  async findTokensByUser(userId: string): Promise<string[]> {
    const tokens = await this.model.distinct("token", { user: userId });
    return tokens.map((token) => String(token));
  }

  deleteForUser(token: string, userId: string) {
    return this.model.findOneAndDelete({ token, user: userId });
  }

  deleteAllForUser(userId: string, session?: ClientSession | null) {
    return this.model.deleteMany(
      { user: userId },
      session ? { session } : {},
    );
  }

  deleteByTokens(tokens: string[], session?: ClientSession | null) {
    if (tokens.length === 0) {
      return Promise.resolve({ deletedCount: 0 });
    }

    return this.model.deleteMany(
      { token: { $in: tokens } },
      session ? { session } : {},
    );
  }
}

export default new DeviceTokenRepo();
