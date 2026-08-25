import { Repository, In } from "typeorm";
import { AppDataSource } from "../config/data-source";
import { Booking, BookingStatus } from "../entities/Booking";
import { Bike, BikeStatus } from "../entities/Bike";
import { UserRole } from "../entities/User";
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

    return this.getById(saved.id, userId, UserRole.USER);
  }

  parseBookingId(raw: string | undefined): number {
    const id = Number(raw);
    if (!raw || !Number.isInteger(id) || id <= 0) {
      throw new AppError("Booking id must be a positive integer", 400);
    }
    return id;
  }

  assertCanAccess(booking: Booking, userId: number, role: UserRole): void {
    if (role === UserRole.ADMIN || booking.userId === userId) {
      return;
    }
    throw new AppError("You do not have access to this booking", 403);
  }

  async getById(bookingId: number, userId: number, role: UserRole): Promise<Booking> {
    const booking = await this.bookingRepository.findOne({ where: { id: bookingId } });
    if (!booking) {
      throw new AppError("Booking not found", 404);
    }
    this.assertCanAccess(booking, userId, role);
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

  async checkIn(bookingId: number, userId: number, role: UserRole): Promise<Booking> {
    const booking = await this.getById(bookingId, userId, role);

    if (booking.status === BookingStatus.ACTIVE) {
      return booking;
    }
    if (booking.status !== BookingStatus.UPCOMING) {
      throw new AppError("Only upcoming bookings can be checked in", 400);
    }

    booking.status = BookingStatus.ACTIVE;
    await this.bookingRepository.save(booking);

    return booking;
  }

  async checkOut(bookingId: number, userId: number, role: UserRole): Promise<Booking> {
    const booking = await this.getById(bookingId, userId, role);

    if (booking.status === BookingStatus.COMPLETED) {
      return booking;
    }
    if (booking.status !== BookingStatus.ACTIVE) {
      throw new AppError("Only active bookings can be checked out", 400);
    }

    booking.status = BookingStatus.COMPLETED;
    await this.bookingRepository.save(booking);

    const bike = await this.bikeRepository.findOne({ where: { id: booking.bikeId } });
    if (bike) {
      bike.status = BikeStatus.AVAILABLE;
      await this.bikeRepository.save(bike);
    }

    return booking;
  }

  async cancelBooking(bookingId: number, userId: number, role: UserRole): Promise<Booking> {
    const booking = await this.getById(bookingId, userId, role);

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
}
