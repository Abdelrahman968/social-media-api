import { z } from "zod";
import {
  ageValidation,
  emailValidation,
  genderValidation,
  identifierValidation,
  nameValidation,
  otpValidation,
  passwordValidation,
  phoneValidation,
  rememberMeValidation,
  userNameValidation,
} from "@/app/common/validation/user-validation.js";

export const userRegisterSchema = z
  .object({
    firstName: nameValidation,
    lastName: nameValidation,
    username: userNameValidation,
    email: emailValidation,
    password: passwordValidation,
    confirmPassword: passwordValidation,
    phone: phoneValidation,
    age: ageValidation,
    gender: genderValidation,
    rememberMe: rememberMeValidation,
  })
  .superRefine((data, ctx) => {
    if (data.password !== data.confirmPassword) {
      ctx.addIssue({
        code: "custom",
        message: "Passwords do not match",
        path: ["confirmPassword"],
      });
    }
  });

export const userLoginSchema = z.object({
  identifier: identifierValidation,
  password: passwordValidation,
  rememberMe: rememberMeValidation,
});

export const verifyEmailSchema = z.object({
  email: emailValidation,
  otp: otpValidation,
});

export const resendVerificationSchema = z.object({
  email: emailValidation,
});

export const forgotPasswordSchema = z.object({
  email: emailValidation,
});

export const resetPasswordSchema = z
  .object({
    email: emailValidation,
    otp: otpValidation,
    newPassword: passwordValidation,
    confirmPassword: passwordValidation,
  })
  .superRefine((data, ctx) => {
    if (data.newPassword !== data.confirmPassword) {
      ctx.addIssue({
        code: "custom",
        message: "Passwords do not match",
        path: ["confirmPassword"],
      });
    }
  });

export const changePasswordSchema = z
  .object({
    currentPassword: passwordValidation,
    newPassword: passwordValidation,
    confirmPassword: passwordValidation,
  })
  .superRefine((data, ctx) => {
    if (data.newPassword !== data.confirmPassword) {
      ctx.addIssue({
        code: "custom",
        message: "Passwords do not match",
        path: ["confirmPassword"],
      });
    }
    if (data.currentPassword === data.newPassword) {
      ctx.addIssue({
        code: "custom",
        message: "New password must be different from current password",
        path: ["newPassword"],
      });
    }
  });

export const googleIdTokenSchema = z.object({
  idToken: z.string().trim().min(1, "Google ID token is required"),
  rememberMe: rememberMeValidation,
});

export type userRegister = z.output<typeof userRegisterSchema>;
export type userLogin = z.output<typeof userLoginSchema>;
export type verifyEmailInput = z.output<typeof verifyEmailSchema>;
export type resendVerificationInput = z.output<typeof resendVerificationSchema>;
export type forgotPasswordInput = z.output<typeof forgotPasswordSchema>;
export type resetPasswordInput = z.output<typeof resetPasswordSchema>;
export type changePasswordInput = z.output<typeof changePasswordSchema>;
export type googleIdTokenInput = z.output<typeof googleIdTokenSchema>;
