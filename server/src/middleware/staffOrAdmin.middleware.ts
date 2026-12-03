import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "./auth.middleware";
import { UserRole } from "../entities/User";

/**
 * Middleware that allows access only to users with STAFF or ADMIN roles.
 * Required for pickup and return booking lifecycle transitions.
 */
export function staffOrAdminMiddleware(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  if (
    !req.user ||
    (req.user.role !== UserRole.STAFF && req.user.role !== UserRole.ADMIN)
  ) {
    return res.status(403).json({
      message: "Staff or admin access required",
    });
  }
  next();
}
