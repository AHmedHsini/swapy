import type { UserRole } from "@prisma/client";
import type { NextFunction, Request, RequestHandler, Response } from "express";
import jwt from "jsonwebtoken";

import { env } from "../config/env.js";
import { HttpError } from "./http-error.js";

export type AuthContext = {
  id: string;
  role: UserRole;
};

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}

type TokenPayload = {
  sub: string;
  role: UserRole;
};

function readToken(req: Request): AuthContext | undefined {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice("Bearer ".length) : undefined;
  if (!token) return undefined;
  try {
    const payload = jwt.verify(token, env.jwtSecret) as TokenPayload;
    return { id: payload.sub, role: payload.role };
  } catch {
    return undefined;
  }
}

export const authenticate: RequestHandler = (req: Request, _res: Response, next: NextFunction) => {
  const auth = readToken(req);
  if (!auth) {
    next(new HttpError(401, "Authentication required"));
    return;
  }
  req.auth = auth;
  next();
};

/** Attaches req.auth when a valid token is present; does not fail if missing. */
export const optionalAuthenticate: RequestHandler = (req: Request, _res: Response, next: NextFunction) => {
  req.auth = readToken(req);
  next();
};
