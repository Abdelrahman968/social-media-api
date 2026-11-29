declare global {
  namespace Express {
    interface Request {
      requestId?: string;
      validate?: {
        body?: any;
        query?: any;
        params?: any;
      };
    }
  }
}

export {};
