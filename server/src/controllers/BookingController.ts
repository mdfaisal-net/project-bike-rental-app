import { Response } from "express";
import { BookingService } from "../services/BookingService";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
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

export class BookingController {
  private bookingService: BookingService;

  constructor() {
    this.bookingService = new BookingService();
  }

  create = async (req: AuthenticatedRequest, res: Response) => {
    const booking = await this.bookingService.createBooking(req.user!.id, req.body);
    res.status(201).json(booking);
  };

  getById = async (req: AuthenticatedRequest, res: Response) => {
    const booking = await this.bookingService.getById(Number(req.params.id), req.user!.id);
    res.status(200).json(booking);
  };

  history = async (req: AuthenticatedRequest, res: Response) => {
    const bookings = await this.bookingService.getHistory(req.user!.id);
    res.status(200).json(bookings);
  };

  upcoming = async (req: AuthenticatedRequest, res: Response) => {
    const bookings = await this.bookingService.getUpcoming(req.user!.id);
    res.status(200).json(bookings);
  };

  pickup = async (req: AuthenticatedRequest, res: Response) => {
    const bookingId = normalizeBookingIdentifier(req.body);
    const booking = await this.bookingService.pickupBooking(bookingId);
    res.status(200).json(booking);
  };

  returnBooking = async (req: AuthenticatedRequest, res: Response) => {
    const bookingId = normalizeBookingIdentifier(req.body);
    const booking = await this.bookingService.returnBooking(bookingId);
    res.status(200).json(booking);
  };

  cancel = async (req: AuthenticatedRequest, res: Response) => {
    const booking = await this.bookingService.cancelBooking(
      Number(req.params.id),
      req.user!.id
    );
    res.status(200).json(booking);
  };
}
