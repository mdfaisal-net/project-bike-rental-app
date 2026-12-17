import { describe, expect, it } from "vitest";
import { AppError } from "../errors/AppError";
import { normalizeBookingIdentifier } from "./lifecycleIdentifier";

describe("normalizeBookingIdentifier", () => {
  it("accepts a numeric booking ID", () => {
    expect(normalizeBookingIdentifier({ bookingId: 123 })).toBe(123);
  });

  it("accepts a numeric string booking ID", () => {
    expect(normalizeBookingIdentifier({ bookingId: "123" })).toBe(123);
  });

  it("accepts a QR payload booking ID", () => {
    expect(normalizeBookingIdentifier({ qrPayload: { bookingId: 456 } })).toBe(456);
  });

  it("rejects missing identifiers with 400", () => {
    expect(() => normalizeBookingIdentifier({}))
      .toThrowError(new AppError("bookingId or qrPayload.bookingId is required", 400));
  });

  it("rejects zero, negative, fractional, and unsafe identifiers", () => {
    for (const bookingId of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
      expect(() => normalizeBookingIdentifier({ bookingId }))
        .toThrowError(new AppError("bookingId must be a positive integer", 400));
    }
  });
});
