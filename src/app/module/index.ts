import { Router } from "express";
import systemRouter from "@/app/module/system/system.router.js";
import authRouter from "@/app/module/auth/auth.router.js";
import userRouter from "@/app/module/user/user.router.js";

const router = Router();

router.use("/system", systemRouter);
router.use("/auth", authRouter);
router.use("/users", userRouter);

export default router;
