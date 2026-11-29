import { Router } from "express";
import * as authController from "./auth.controller.js";
import { userRegisterSchema } from "@/app/module/auth/auth.zod.js";
import { validateBody } from "@/app/common/middleware/zod/validate.middleware.js";

const authRouter = Router();

authRouter.post(
  "/register",
  validateBody(userRegisterSchema),
  authController.registerController,
);

export default authRouter;
