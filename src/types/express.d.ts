import type { Role } from "@/app/common/types/user.types.ts";

declare global {
  namespace Express {
    interface Request {
      user?: { id: string; role: Role; jti: string; exp: number };
      requestId?: string;
      validate?: {
        body?: any;
        query?: any;
        params?: any;
      };
    }
    interface Response {
      validateBody?: string;
    }
  }
}

export {};
