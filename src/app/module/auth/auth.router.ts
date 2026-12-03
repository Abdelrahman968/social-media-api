import { Router } from "express";
import * as authController from "./auth.controller.js";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  googleIdTokenSchema,
  resendVerificationSchema,
  resetPasswordSchema,
  userLoginSchema,
  userRegisterSchema,
  verifyEmailSchema,
} from "@/app/module/auth/auth.zod.js";
import { validateBody } from "@/app/common/middleware/zod/validate.middleware.js";
import { authenticate } from "@/app/common/middleware/security/authenticate.middleware.js";

const authRouter = Router();

authRouter.post(
  "/register",
  validateBody(userRegisterSchema),
  authController.registerController,
);

authRouter.post(
  "/verify-email",
  validateBody(verifyEmailSchema),
  authController.verifyEmailController,
);

authRouter.post(
  "/resend-verification",
  validateBody(resendVerificationSchema),
  authController.resendVerificationController,
);

authRouter.post(
  "/login",
  validateBody(userLoginSchema),
  authController.loginController,
);

authRouter.post("/logout", authenticate, authController.logoutController);

authRouter.post("/refresh-token", authController.refreshTokenController);

authRouter.post(
  "/forgot-password",
  validateBody(forgotPasswordSchema),
  authController.forgotPasswordController,
);

authRouter.post(
  "/reset-password",
  validateBody(resetPasswordSchema),
  authController.resetPasswordController,
);

authRouter.patch(
  "/change-password",
  authenticate,
  validateBody(changePasswordSchema),
  authController.changePasswordController,
);

authRouter.get("/google", authController.googleAuthRedirectController);
authRouter.get("/google/callback", authController.googleAuthCallbackController);
authRouter.post(
  "/google",
  validateBody(googleIdTokenSchema),
  authController.googleIdTokenController,
);

export default authRouter;
