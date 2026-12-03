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

  cancel = async (req: AuthenticatedRequest, res: Response) => {
    const booking = await this.bookingService.cancelBooking(
      Number(req.params.id),
      req.user!.id
    );
    res.status(200).json(booking);
  };

  /**
   * PUT /api/bookings/:id/pickup
   * Requires STAFF or ADMIN role (enforced by staffOrAdminMiddleware on the route).
   * Transitions the booking from UPCOMING to ACTIVE.
   */
  pickup = async (req: AuthenticatedRequest, res: Response) => {
    const booking = await this.bookingService.pickupBooking(Number(req.params.id));
    res.status(200).json(booking);
  };

  /**
   * PUT /api/bookings/:id/return
   * Requires STAFF or ADMIN role (enforced by staffOrAdminMiddleware on the route).
   * Transitions the booking from ACTIVE to COMPLETED.
   */
  return = async (req: AuthenticatedRequest, res: Response) => {
    const booking = await this.bookingService.returnBooking(Number(req.params.id));
    res.status(200).json(booking);
  };
}
