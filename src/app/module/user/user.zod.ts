import { Gender } from "@/app/common/types/user.types.js";
import {
  ageValidation,
  nameValidation,
  phoneValidation,
  userNameValidation,
} from "@/app/common/validation/user-validation.js";
import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, "Invalid user ID format");

const optionalUrlSchema = z.union([z.url("Invalid URL"), z.literal("")]);

export const updateProfileSchema = z
  .object({
    firstName: nameValidation.optional(),
    lastName: nameValidation.optional(),
    username: userNameValidation.optional(),
    bio: z
      .string()
      .trim()
      .max(300, "Bio must be at most 300 characters")
      .optional(),
    avatar: optionalUrlSchema.optional(),
    coverImage: optionalUrlSchema.optional(),
    phone: phoneValidation.optional(),
    age: ageValidation.optional(),
    gender: z.enum(Object.values(Gender)).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one profile field must be provided",
  });

export const updateSettingsSchema = z.object({
  isPrivate: z.boolean(),
});

export const searchUsersQuerySchema = z.object({
  q: z.string().trim().min(1, "Search query is required").max(100),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const suggestionsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const userIdParamSchema = z.object({
  userId: objectIdSchema,
});

export const followerIdParamSchema = z.object({
  followerId: objectIdSchema,
});

export const profileIdentifierParamSchema = z.object({
  identifier: z.string().trim().min(1).max(50),
});

export type UpdateProfileInput = z.output<typeof updateProfileSchema>;
export type UpdateSettingsInput = z.output<typeof updateSettingsSchema>;
export type SearchUsersQuery = z.output<typeof searchUsersQuerySchema>;
export type SuggestionsQuery = z.output<typeof suggestionsQuerySchema>;
export type PaginationQuery = z.output<typeof paginationQuerySchema>;
