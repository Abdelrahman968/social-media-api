import { registerService } from "@/app/module/auth/auth.service.js";
import type { NextFunction, Request, RequestHandler, Response } from "express";

export const registerController: RequestHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await registerService(res.locals.validatedBody);
    res.status(201).json({
      message: "User created successfully",
      user: result,
    });
  } catch (error) {
    next(error);
  }
};
