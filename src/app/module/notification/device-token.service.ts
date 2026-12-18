import { ErrorCode } from "@/app/common/constants/error-codes.js";
import { NotFoundError } from "@/app/common/errors/app-error.js";
import deviceTokenRepository from "@/app/db/repository/device-token.repository.js";
import type { DeviceTokenInput } from "@/app/module/notification/notification.zod.js";

export const registerDeviceTokenService = async (
  userId: string,
  { token }: DeviceTokenInput,
) => {
  return deviceTokenRepository.upsertForUser(userId, token);
};

export const unregisterDeviceTokenService = async (
  userId: string,
  { token }: DeviceTokenInput,
): Promise<void> => {
  const deleted = await deviceTokenRepository.deleteForUser(token, userId);

  if (!deleted) {
    throw new NotFoundError(
      "Device token not found",
      ErrorCode.DEVICE_TOKEN_NOT_FOUND,
    );
  }
};

export const removeAllDeviceTokensService = async (
  userId: string,
): Promise<void> => {
  await deviceTokenRepository.deleteAllForUser(userId);
};
