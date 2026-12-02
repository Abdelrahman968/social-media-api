import { z } from "zod";
import {
  ageValidation,
  emailValidation,
  genderValidation,
  identifierValidation,
  nameValidation,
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

export type userRegister = z.output<typeof userRegisterSchema>;
export type userLogin = z.output<typeof userLoginSchema>;
