import { Router } from "express";
import * as authController from "./auth.controller.js";
import {
  userLoginSchema,
  userRegisterSchema,
} from "@/app/module/auth/auth.zod.js";
import { validateBody } from "@/app/common/middleware/zod/validate.middleware.js";

const authRouter = Router();

authRouter.post(
  "/register",
  validateBody(userRegisterSchema),
  authController.registerController,
);

authRouter.post(
  "/login",
  validateBody(userLoginSchema),
  authController.loginController,
);

export default authRouter;
