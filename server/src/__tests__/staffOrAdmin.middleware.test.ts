import { Request, Response, NextFunction } from "express";
import { staffOrAdminMiddleware } from "../middleware/staffOrAdmin.middleware";
import { UserRole } from "../entities/User";
import { AuthenticatedRequest } from "../middleware/auth.middleware";

function makeReq(role?: UserRole): AuthenticatedRequest {
  const req = {} as AuthenticatedRequest;
  if (role !== undefined) {
    req.user = { id: 1, email: "test@test.com", role };
  }
  return req;
}

function makeRes() {
  const json = jest.fn();
  const status = jest.fn().mockReturnValue({ json });
  return { status, json } as unknown as Response;
}

describe("staffOrAdminMiddleware", () => {
  let next: NextFunction;

  beforeEach(() => {
    next = jest.fn();
  });

  it("calls next() for STAFF role", () => {
    const req = makeReq(UserRole.STAFF);
    const res = makeRes();
    staffOrAdminMiddleware(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);
  });

  it("calls next() for ADMIN role", () => {
    const req = makeReq(UserRole.ADMIN);
    const res = makeRes();
    staffOrAdminMiddleware(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);
  });

  it("returns 403 for USER role", () => {
    const req = makeReq(UserRole.USER);
    const res = makeRes();
    staffOrAdminMiddleware(req, res, next);
    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(403);
  });

  it("returns 403 when req.user is not set (unauthenticated)", () => {
    const req = makeReq();
    const res = makeRes();
    staffOrAdminMiddleware(req, res, next);
    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(403);
  });
});
