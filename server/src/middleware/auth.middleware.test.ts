import { describe, expect, it, vi } from "vitest";
import jwt from "jsonwebtoken";
import { authMiddleware } from "./auth.middleware";

function responseMock() {
  return {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  };
}

describe("authMiddleware", () => {
  it("rejects requests without a bearer token", () => {
    const req = { headers: {} } as any;
    const res = responseMock() as any;
    const next = vi.fn();

    authMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("fails closed with 500 when JWT_SECRET is missing", () => {
    delete process.env.JWT_SECRET;
    const req = { headers: { authorization: "Bearer test" } } as any;
    const res = responseMock() as any;
    const next = vi.fn();

    authMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(next).not.toHaveBeenCalled();
  });

  it("accepts a valid token", () => {
    process.env.JWT_SECRET = "test-secret";
    const token = jwt.sign({ id: 1, email: "user@example.com", role: "USER" }, "test-secret");
    const req = { headers: { authorization: `Bearer ${token}` } } as any;
    const res = responseMock() as any;
    const next = vi.fn();

    authMiddleware(req, res, next);

    expect(req.user).toMatchObject({ id: 1, role: "USER" });
    expect(next).toHaveBeenCalledOnce();
  });

  it("rejects an invalid or expired token", () => {
    process.env.JWT_SECRET = "test-secret";
    const req = { headers: { authorization: "Bearer invalid" } } as any;
    const res = responseMock() as any;
    const next = vi.fn();

    authMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });
});
