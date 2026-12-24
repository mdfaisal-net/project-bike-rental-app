import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseBookingIdInput } from "./bookingId.ts";

describe("parseBookingIdInput", () => {
  it("parses a raw numeric booking ID", () => {
    assert.equal(parseBookingIdInput("12"), 12);
  });

  it("parses a QR JSON payload", () => {
    assert.equal(parseBookingIdInput('{"bookingId": 12}'), 12);
  });

  it("trims surrounding whitespace", () => {
    assert.equal(parseBookingIdInput(" 42 "), 42);
  });

  it("returns null for invalid input", () => {
    for (const raw of ["", "abc", "{}", '{"bookingId": 0}']) {
      assert.equal(parseBookingIdInput(raw), null, `input: ${raw}`);
    }
  });
});
