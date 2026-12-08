import type { AuthUser } from "../utils/token.js";

declare global {
  namespace Express {
    interface Request {
      /** Set by the `authenticate` middleware. */
      user?: AuthUser;
      /** Parsed + coerced query/params set by the `validate` middleware (req.query is read-only in Express 5). */
      validated: {
        query?: any;
        params?: any;
      };
    }
  }
}

export {};
