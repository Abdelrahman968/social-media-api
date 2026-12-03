import { Gender } from "@/app/common/types/user.types.js";
import { z } from "zod";

export const nameValidation = z
  .string()
  .trim()
  .min(3, "name must be at least 3 characters")
  .max(20, "name must be at most 20 characters")
  .regex(/^[A-Za-z]+$/, "name must contain letters only")
  .transform((value) => {
    return value.charAt(0).toUpperCase() + value.slice(1);
  });

export const userNameValidation = z
  .string()
  .trim()
  .min(3, "Username must be at least 3 characters")
  .max(30, "Username must be at most 30 characters")
  .regex(
    /^[a-zA-Z0-9_]+$/,
    "Username can only contain letters, numbers, and underscores",
  );

export const emailValidation = z
  .email("Invalid email address")
  .trim()
  .toLowerCase();

export const passwordValidation = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(30, "Password must be at most 30 characters");

export const phoneValidation = z
  .string()
  .regex(/^\+?[0-9]{10,15}$/, "Invalid phone number");

export const ageValidation = z
  .number()
  .int()
  .min(13, "Minimum age is 13")
  .max(120, "Invalid age");

export const genderValidation = z
  .enum(Object.values(Gender))
  .default(Gender.NOT_SPECIFIED);

export const rememberMeValidation = z.boolean().default(false);

export const identifierValidation = z
  .string()
  .trim()
  .min(1, "Username or email is required")
  .max(254);

export const otpValidation = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "OTP must be a 6-digit code");
