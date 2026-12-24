import { Repository, In } from "typeorm";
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

  private assertValidBookingId(bookingId: number): void {
    if (!Number.isInteger(bookingId) || bookingId <= 0) {
      throw new AppError("Invalid booking ID", 400);
    }
  }

  async pickupBooking(bookingId: number): Promise<Booking> {
    this.assertValidBookingId(bookingId);

    const booking = await this.bookingRepository.findOne({ where: { id: bookingId } });
    if (!booking) {
      throw new AppError("Booking not found", 404);
    }
    if (booking.status !== BookingStatus.UPCOMING) {
      throw new AppError("Only upcoming bookings can be picked up", 409);
    }

    booking.status = BookingStatus.ACTIVE;
    return this.bookingRepository.save(booking);
  }

  async returnBooking(bookingId: number): Promise<Booking> {
    this.assertValidBookingId(bookingId);

    return AppDataSource.transaction(async (manager) => {
      const bookingRepo = manager.getRepository(Booking);
      const bikeRepo = manager.getRepository(Bike);

      const booking = await bookingRepo.findOne({ where: { id: bookingId } });
      if (!booking) {
        throw new AppError("Booking not found", 404);
      }
      if (booking.status !== BookingStatus.ACTIVE) {
        throw new AppError("Only active bookings can be returned", 409);
      }

      booking.status = BookingStatus.COMPLETED;
      await bookingRepo.save(booking);

      const bike = await bikeRepo.findOne({ where: { id: booking.bikeId } });
      if (bike && bike.status === BikeStatus.BOOKED) {
        bike.status = BikeStatus.AVAILABLE;
        await bikeRepo.save(bike);
      }
      if (bike) {
        booking.bike = bike;
      }

      return booking;
    });
  }
}
