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

  async pickupBooking(bookingId: number): Promise<Booking> {
    if (!Number.isSafeInteger(bookingId) || bookingId <= 0) {
      throw new AppError("bookingId must be a positive integer", 400);
    }

    return AppDataSource.transaction(async (manager) => {
      const bookingRepository = manager.getRepository(Booking);
      const bikeRepository = manager.getRepository(Bike);
      const booking = await bookingRepository.findOne({ where: { id: bookingId } });

      if (!booking) {
        throw new AppError("Booking not found", 404);
      }
      if (booking.status !== BookingStatus.UPCOMING) {
        throw new AppError("Only upcoming bookings can be picked up", 409);
      }

      const bike = await bikeRepository.findOne({ where: { id: booking.bikeId } });
      if (!bike) {
        throw new AppError("Bike not found for booking", 409);
      }
      if (bike.status !== BikeStatus.BOOKED) {
        throw new AppError("Bike is not in the booked state", 409);
      }

      const result = await bookingRepository.update(
        { id: bookingId, status: BookingStatus.UPCOMING },
        { status: BookingStatus.ACTIVE }
      );
      if (result.affected !== 1) {
        throw new AppError("Booking status changed concurrently", 409);
      }

      const updated = await bookingRepository.findOne({ where: { id: bookingId } });
      if (!updated) {
        throw new AppError("Booking disappeared during pickup", 409);
      }
      return updated;
    });
  }

  async returnBooking(bookingId: number): Promise<Booking> {
    if (!Number.isSafeInteger(bookingId) || bookingId <= 0) {
      throw new AppError("bookingId must be a positive integer", 400);
    }

    return AppDataSource.transaction(async (manager) => {
      const bookingRepository = manager.getRepository(Booking);
      const bikeRepository = manager.getRepository(Bike);
      const booking = await bookingRepository.findOne({ where: { id: bookingId } });

      if (!booking) {
        throw new AppError("Booking not found", 404);
      }
      if (booking.status !== BookingStatus.ACTIVE) {
        throw new AppError("Only active bookings can be returned", 409);
      }

      const bike = await bikeRepository.findOne({ where: { id: booking.bikeId } });
      if (!bike) {
        throw new AppError("Bike not found for booking", 409);
      }
      if (bike.status !== BikeStatus.BOOKED) {
        throw new AppError("Bike is not in the booked state", 409);
      }

      const result = await bookingRepository.update(
        { id: bookingId, status: BookingStatus.ACTIVE },
        { status: BookingStatus.COMPLETED }
      );
      if (result.affected !== 1) {
        throw new AppError("Booking status changed concurrently", 409);
      }

      const bikeResult = await bikeRepository.update(
        { id: booking.bikeId, status: BikeStatus.BOOKED },
        { status: BikeStatus.AVAILABLE }
      );
      if (bikeResult.affected !== 1) {
        throw new AppError("Bike status changed concurrently", 409);
      }

      const updated = await bookingRepository.findOne({ where: { id: bookingId } });
      if (!updated) {
        throw new AppError("Booking disappeared during return", 409);
      }
      return updated;
    });
  }

  async cancelBooking(bookingId: number, userId: number): Promise<Booking> {
    if (!Number.isSafeInteger(bookingId) || bookingId <= 0) {
      throw new AppError("bookingId must be a positive integer", 400);
    }

    return AppDataSource.transaction(async (manager) => {
      const bookingRepository = manager.getRepository(Booking);
      const bikeRepository = manager.getRepository(Bike);
      const booking = await bookingRepository.findOne({ where: { id: bookingId } });

      if (!booking) {
        throw new AppError("Booking not found", 404);
      }
      if (booking.userId !== userId) {
        throw new AppError("You do not have access to this booking", 403);
      }
      if (
        booking.status !== BookingStatus.UPCOMING &&
        booking.status !== BookingStatus.ACTIVE
      ) {
        throw new AppError("Only upcoming or active bookings can be cancelled", 409);
      }

      const bike = await bikeRepository.findOne({ where: { id: booking.bikeId } });
      if (!bike) {
        throw new AppError("Bike not found for booking", 409);
      }
      if (bike.status !== BikeStatus.BOOKED) {
        throw new AppError("Bike is not in the booked state", 409);
      }

      const bookingResult = await bookingRepository.update(
        { id: bookingId, status: In([BookingStatus.UPCOMING, BookingStatus.ACTIVE]) },
        { status: BookingStatus.CANCELLED }
      );
      if (bookingResult.affected !== 1) {
        throw new AppError("Booking status changed concurrently", 409);
      }

      const bikeResult = await bikeRepository.update(
        { id: booking.bikeId, status: BikeStatus.BOOKED },
        { status: BikeStatus.AVAILABLE }
      );
      if (bikeResult.affected !== 1) {
        throw new AppError("Bike status changed concurrently", 409);
      }

      const updated = await bookingRepository.findOne({ where: { id: bookingId } });
      if (!updated) {
        throw new AppError("Booking disappeared during cancellation", 409);
      }
      return updated;
    });
  }
}
