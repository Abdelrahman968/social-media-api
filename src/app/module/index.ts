import { Router } from "express";
import systemRouter from "@/app/module/system/system.router.js";
import authRouter from "@/app/module/auth/auth.router.js";
import userRouter from "@/app/module/user/user.router.js";
import postRouter from "@/app/module/post/post.router.js";
import commentRouter from "@/app/module/comment/comment.router.js";

const router = Router();

router.use("/system", systemRouter);
router.use("/auth", authRouter);
router.use("/users", userRouter);
router.use("/posts", postRouter);
router.use("/comments", commentRouter);

export default router;
