import { Response } from "express";
import { BookingService } from "../services/BookingService";
import { AuthenticatedRequest } from "../middleware/auth.middleware";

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
    const id = this.bookingService.parseBookingId(req.params.id);
    const booking = await this.bookingService.getById(id, req.user!.id, req.user!.role);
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

  cancel = async (req: AuthenticatedRequest, res: Response) => {
    const id = this.bookingService.parseBookingId(req.params.id);
    const booking = await this.bookingService.cancelBooking(
      id,
      req.user!.id,
      req.user!.role
    );
    res.status(200).json(booking);
  };

  checkIn = async (req: AuthenticatedRequest, res: Response) => {
    const id = this.bookingService.parseBookingId(req.params.id);
    const booking = await this.bookingService.checkIn(id, req.user!.id, req.user!.role);
    res.status(200).json(booking);
  };

  checkOut = async (req: AuthenticatedRequest, res: Response) => {
    const id = this.bookingService.parseBookingId(req.params.id);
    const booking = await this.bookingService.checkOut(id, req.user!.id, req.user!.role);
    res.status(200).json(booking);
  };
}
