import userRepository from "@/app/db/repository/user.repository.js";
import type { userRegister } from "@/app/module/auth/auth.zod.js";
import { hash } from "@/app/common/utils/argon/hash.js";
import {
  generateAccessToken,
  generateRefreshToken,
} from "@/app/common/utils/jwt.js";

export const registerService = async (body: userRegister) => {
  const { email, username, password } = body;

  await userRepository.ensureAvailable("email", email);
  await userRepository.ensureAvailable("username", username);

  const hashedPassword = await hash(password);

  const newUser = await userRepository.create({
    ...body,
    password: hashedPassword,
  });

  const accessToken = generateAccessToken(newUser);
  const refreshToken = generateRefreshToken(newUser);

  return {
    newUser,
    accessToken,
    refreshToken,
  };
};
