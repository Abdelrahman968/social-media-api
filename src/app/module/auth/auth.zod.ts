import { z } from "zod";
import {
  ageValidation,
  emailValidation,
  genderValidation,
  nameValidation,
  passwordValidation,
  phoneValidation,
  userNameValidation,
} from "@/app/common/validation/user-validation.js";

export const userRegisterSchema = z.object({
  firstName: nameValidation,
  lastName: nameValidation,
  username: userNameValidation,
  email: emailValidation,
  password: passwordValidation,
  phone: phoneValidation,
  age: ageValidation,
  gender: genderValidation,
});

export type userRegister = z.output<typeof userRegisterSchema>;
