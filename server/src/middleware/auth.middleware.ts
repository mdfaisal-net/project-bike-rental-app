import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { UserRole } from "../entities/User";
import { getJwtSecret } from "../config/auth";

export interface AuthTokenPayload {
  id: number;
  email: string;
  role: UserRole;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthTokenPayload;
}

export function authMiddleware(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Missing or invalid authorization header" });
  }

  const token = header.substring("Bearer ".length);
  let secret: string;
  try {
    secret = getJwtSecret();
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server authentication configuration is invalid" });
  }

  try {
    const payload = jwt.verify(token, secret) as AuthTokenPayload;
    req.user = payload;
    next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}
