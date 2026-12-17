import { Response } from "express";
import { BookingService } from "../services/BookingService";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { normalizeBookingIdentifier } from "../utils/lifecycleIdentifier";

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
