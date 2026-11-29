import { Router } from "express";
import * as authController from "./auth.controller.js";
import { userRegisterSchema } from "@/app/module/auth/auth.zod.js";
import { validate } from "@/app/common/middleware/zod/validate.middleware.js";

const authRouter = Router();

authRouter.post(
  "/register",
  validate(userRegisterSchema),
  authController.registerController,
);

export default authRouter;
