import "reflect-metadata";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getRepository: vi.fn(),
  transaction: vi.fn(),
}));

vi.mock("../config/data-source", () => ({
  AppDataSource: {
    getRepository: mocks.getRepository,
    transaction: mocks.transaction,
  },
}));

vi.mock("./QrCodeService", () => ({
  QrCodeService: class {
    generateForBooking = vi.fn();
  },
}));

vi.mock("../entities/Booking", () => ({
  BookingStatus: {
    UPCOMING: "UPCOMING",
    ACTIVE: "ACTIVE",
    COMPLETED: "COMPLETED",
    CANCELLED: "CANCELLED",
  },
  Booking: class Booking {},
}));

vi.mock("../entities/Bike", () => ({
  BikeStatus: {
    AVAILABLE: "AVAILABLE",
    BOOKED: "BOOKED",
    MAINTENANCE: "MAINTENANCE",
  },
  Bike: class Bike {},
}));

import { BookingService } from "./BookingService";
import { BookingStatus } from "../entities/Booking";
import { BikeStatus } from "../entities/Bike";

describe("BookingService lifecycle operations", () => {
  let bookingRepository: any;
  let bikeRepository: any;

  beforeEach(() => {
    bookingRepository = {
      findOne: vi.fn(),
      update: vi.fn(),
    };
    bikeRepository = {
      findOne: vi.fn(),
      update: vi.fn(),
    };

    mocks.getRepository.mockImplementation(() => bookingRepository);
    mocks.transaction.mockImplementation(async (callback: (manager: any) => unknown) =>
      callback({
        getRepository: vi.fn()
          .mockReturnValueOnce(bookingRepository)
          .mockReturnValueOnce(bikeRepository),
      })
    );
  });

  it("picks up an upcoming booking and keeps the bike booked", async () => {
    bookingRepository.findOne
      .mockResolvedValueOnce({ id: 12, bikeId: 7, status: BookingStatus.UPCOMING })
      .mockResolvedValueOnce({ id: 12, bikeId: 7, status: BookingStatus.ACTIVE });
    bikeRepository.findOne.mockResolvedValue({ id: 7, status: BikeStatus.BOOKED });
    bookingRepository.update.mockResolvedValue({ affected: 1 });

    const service = new BookingService();
    const result = await service.pickupBooking(12);

    expect(result.status).toBe(BookingStatus.ACTIVE);
    expect(bookingRepository.update).toHaveBeenCalled();
  });

  it("rejects duplicate pickup with conflict", async () => {
    bookingRepository.findOne.mockResolvedValue({
      id: 12,
      bikeId: 7,
      status: BookingStatus.ACTIVE,
    });
    bikeRepository.findOne.mockResolvedValue({ id: 7, status: BikeStatus.BOOKED });
    const service = new BookingService();

    await expect(service.pickupBooking(12)).rejects.toMatchObject({
      statusCode: 409,
    });
  });

  it("returns an active booking and makes the bike available", async () => {
    bookingRepository.findOne
      .mockResolvedValueOnce({ id: 12, bikeId: 7, status: BookingStatus.ACTIVE })
      .mockResolvedValueOnce({ id: 12, bikeId: 7, status: BookingStatus.COMPLETED });
    bikeRepository.findOne.mockResolvedValue({ id: 7, status: BikeStatus.BOOKED });
    bookingRepository.update.mockResolvedValue({ affected: 1 });
    bikeRepository.update.mockResolvedValue({ affected: 1 });

    const service = new BookingService();
    const result = await service.returnBooking(12);

    expect(result.status).toBe(BookingStatus.COMPLETED);
    expect(bikeRepository.update).toHaveBeenCalled();
  });
});
