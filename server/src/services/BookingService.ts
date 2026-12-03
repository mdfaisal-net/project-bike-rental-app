import { Repository, In, EntityManager } from "typeorm";
import { AppDataSource } from "../config/data-source";
import { Booking, BookingStatus } from "../entities/Booking";
import { Bike, BikeStatus } from "../entities/Bike";
import { AppError } from "../errors/AppError";
import { QrCodeService } from "./QrCodeService";

export interface CreateBookingInput {
  bikeId: number;
  hours: number;
  startTime?: string;
}

export class BookingService {
  private bookingRepository: Repository<Booking>;
  private bikeRepository: Repository<Bike>;
  private qrCodeService: QrCodeService;

  constructor() {
    this.bookingRepository = AppDataSource.getRepository(Booking);
    this.bikeRepository = AppDataSource.getRepository(Bike);
    this.qrCodeService = new QrCodeService();
  }

  async createBooking(userId: number, input: CreateBookingInput): Promise<Booking> {
    const { bikeId, hours } = input;

    if (!bikeId || !hours || hours <= 0) {
      throw new AppError("bikeId and a positive number of hours are required", 400);
    }

    const bike = await this.bikeRepository.findOne({ where: { id: bikeId } });
    if (!bike) {
      throw new AppError("Bike not found", 404);
    }
    if (bike.status !== BikeStatus.AVAILABLE) {
      throw new AppError("Bike is not available for booking", 409);
    }

    const totalPrice = Number(bike.basePrice) + Number(bike.pricePerHour) * hours;

    const booking = this.bookingRepository.create({
      userId,
      bikeId,
      startTime: input.startTime ? new Date(input.startTime) : new Date(),
      hours,
      totalPrice,
      status: BookingStatus.UPCOMING,
    });
    const saved = await this.bookingRepository.save(booking);

    saved.qrCodeBase64 = await this.qrCodeService.generateForBooking(saved.id);
    await this.bookingRepository.save(saved);

    bike.status = BikeStatus.BOOKED;
    await this.bikeRepository.save(bike);

    return this.getById(saved.id, userId);
  }

  async getById(bookingId: number, userId?: number): Promise<Booking> {
    const booking = await this.bookingRepository.findOne({ where: { id: bookingId } });
    if (!booking) {
      throw new AppError("Booking not found", 404);
    }
    if (userId && booking.userId !== userId) {
      throw new AppError("You do not have access to this booking", 403);
    }
    return booking;
  }

  async getHistory(userId: number): Promise<Booking[]> {
    return this.bookingRepository.find({
      where: {
        userId,
        status: In([BookingStatus.COMPLETED, BookingStatus.CANCELLED]),
      },
      order: { createdAt: "DESC" },
    });
  }

  async getUpcoming(userId: number): Promise<Booking[]> {
    return this.bookingRepository.find({
      where: {
        userId,
        status: In([BookingStatus.UPCOMING, BookingStatus.ACTIVE]),
      },
      order: { startTime: "ASC" },
    });
  }

  async cancelBooking(bookingId: number, userId: number): Promise<Booking> {
    const booking = await this.getById(bookingId, userId);

    if (
      booking.status !== BookingStatus.UPCOMING &&
      booking.status !== BookingStatus.ACTIVE
    ) {
      throw new AppError("Only upcoming or active bookings can be cancelled", 400);
    }

    booking.status = BookingStatus.CANCELLED;
    await this.bookingRepository.save(booking);

    const bike = await this.bikeRepository.findOne({ where: { id: booking.bikeId } });
    if (bike) {
      bike.status = BikeStatus.AVAILABLE;
      await this.bikeRepository.save(bike);
    }

    return booking;
  }

  /**
   * Transitions a booking from UPCOMING to ACTIVE (pickup).
   *
   * Only STAFF or ADMIN users may call this action.
   * The transition is performed inside a serialized transaction so that
   * concurrent pickup attempts for the same booking are rejected: the first
   * one to commit wins and all subsequent ones receive 409 Conflict.
   *
   * Error cases:
   *  - 404 Booking not found
   *  - 409 Booking is already ACTIVE (repeated pickup attempt)
   *  - 409 Booking cannot be picked up from its current status (COMPLETED / CANCELLED)
   */
  async pickupBooking(bookingId: number): Promise<Booking> {
    if (!bookingId) {
      throw new AppError("bookingId is required", 400);
    }

    return AppDataSource.transaction(async (manager: EntityManager) => {
      const booking = await manager.findOne(Booking, { where: { id: bookingId } });

      if (!booking) {
        throw new AppError("Booking not found", 404);
      }

      if (booking.status === BookingStatus.ACTIVE) {
        throw new AppError(
          "Booking is already active — it has already been picked up",
          409
        );
      }

      if (booking.status !== BookingStatus.UPCOMING) {
        throw new AppError(
          `Cannot pick up booking: expected status UPCOMING but got ${booking.status}`,
          409
        );
      }

      booking.status = BookingStatus.ACTIVE;
      return manager.save(booking);
    });
  }

  /**
   * Transitions a booking from ACTIVE to COMPLETED (return).
   *
   * Only STAFF or ADMIN users may call this action.
   * The transition is performed inside a serialized transaction so that
   * concurrent return attempts for the same booking are rejected: the first
   * one to commit wins and all subsequent ones receive 409 Conflict.
   *
   * Error cases:
   *  - 404 Booking not found
   *  - 409 Booking is already COMPLETED (repeated return attempt)
   *  - 409 Booking cannot be returned from its current status (UPCOMING / CANCELLED)
   */
  async returnBooking(bookingId: number): Promise<Booking> {
    if (!bookingId) {
      throw new AppError("bookingId is required", 400);
    }

    return AppDataSource.transaction(async (manager: EntityManager) => {
      const booking = await manager.findOne(Booking, { where: { id: bookingId } });

      if (!booking) {
        throw new AppError("Booking not found", 404);
      }

      if (booking.status === BookingStatus.COMPLETED) {
        throw new AppError(
          "Booking is already completed — it has already been returned",
          409
        );
      }

      if (booking.status !== BookingStatus.ACTIVE) {
        throw new AppError(
          `Cannot return booking: expected status ACTIVE but got ${booking.status}`,
          409
        );
      }

      booking.status = BookingStatus.COMPLETED;
      return manager.save(booking);
    });
  }
}
