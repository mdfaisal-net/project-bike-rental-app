import { AppError } from "../errors/AppError";

export interface BookingIdentifierInput {
  bookingId?: unknown;
  qrPayload?: {
    bookingId?: unknown;
  };
}

export function normalizeBookingIdentifier(body: unknown): number {
  if (!body || typeof body !== "object") {
    throw new AppError("bookingId or qrPayload.bookingId is required", 400);
  }

  const input = body as BookingIdentifierInput;
  const candidate =
    input.bookingId !== undefined
      ? input.bookingId
      : input.qrPayload?.bookingId;

  if (candidate === undefined || candidate === null) {
    throw new AppError("bookingId or qrPayload.bookingId is required", 400);
  }

  const bookingId =
    typeof candidate === "number"
      ? candidate
      : typeof candidate === "string" && /^\d+$/.test(candidate)
        ? Number(candidate)
        : NaN;

  if (!Number.isSafeInteger(bookingId) || bookingId <= 0) {
    throw new AppError("bookingId must be a positive integer", 400);
  }

  return bookingId;
}
