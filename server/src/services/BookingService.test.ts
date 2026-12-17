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
  let state: { booking: any; bike: any };
  let transactionTail: Promise<void>;

  beforeEach(() => {
    mocks.getRepository.mockClear();
    mocks.transaction.mockClear();
    state = { booking: null, bike: null };
    transactionTail = Promise.resolve();
    bookingRepository = {
      findOne: vi.fn(async ({ where }: any) =>
        state.booking?.id === where.id ? { ...state.booking } : null
      ),
      update: vi.fn(async ({ id, status }: any, patch: any) => {
        if (
          state.booking?.id !== id ||
          (typeof status === "string" && state.booking.status !== status)
        ) {
          return { affected: 0 };
        }
        Object.assign(state.booking, patch);
        return { affected: 1 };
      }),
    };
    bikeRepository = {
      findOne: vi.fn(async ({ where }: any) =>
        state.bike?.id === where.id ? { ...state.bike } : null
      ),
      update: vi.fn(async ({ id, status }: any, patch: any) => {
        if (state.bike?.id !== id || state.bike.status !== status) {
          return { affected: 0 };
        }
        Object.assign(state.bike, patch);
        return { affected: 1 };
      }),
    };

    mocks.getRepository.mockImplementation(() => bookingRepository);
    mocks.transaction.mockImplementation(
      async (callback: (manager: any) => unknown) => {
        // Model the serialized transaction boundary used by the SQLite
        // datasource and restore the snapshot when a callback fails.
        const previous = transactionTail;
        let release!: () => void;
        transactionTail = new Promise<void>((resolve) => {
          release = resolve;
        });
        await previous;
        const snapshot = {
          booking: state.booking ? { ...state.booking } : null,
          bike: state.bike ? { ...state.bike } : null,
        };
        try {
          return await callback({
            getRepository: vi.fn()
              .mockReturnValueOnce(bookingRepository)
              .mockReturnValueOnce(bikeRepository),
          });
        } catch (error) {
          state = snapshot;
          throw error;
        } finally {
          release();
        }
      }
    );
  });

  function seed(
    status: string = BookingStatus.UPCOMING,
    bikeStatus: string = BikeStatus.BOOKED
  ) {
    state.booking = { id: 12, userId: 2, bikeId: 7, status };
    state.bike = { id: 7, status: bikeStatus };
  }

  it("picks up an upcoming booking and keeps the bike booked", async () => {
    seed();

    const service = new BookingService();
    const result = await service.pickupBooking(12);

    expect(result.status).toBe(BookingStatus.ACTIVE);
    expect(bookingRepository.update).toHaveBeenCalledWith(
      { id: 12, status: BookingStatus.UPCOMING },
      { status: BookingStatus.ACTIVE }
    );
    expect(state.bike.status).toBe(BikeStatus.BOOKED);
    expect(bikeRepository.update).not.toHaveBeenCalled();
  });

  it.each([
    ["pickupBooking", 0],
    ["pickupBooking", -1],
    ["pickupBooking", 1.5],
    ["pickupBooking", Number.MAX_SAFE_INTEGER + 1],
    ["returnBooking", 0],
    ["returnBooking", -1],
    ["returnBooking", 1.5],
    ["returnBooking", Number.MAX_SAFE_INTEGER + 1],
  ])("rejects malformed %s identifier %s", async (operation, bookingId) => {
    const service = new BookingService();
    await expect(
      (service as any)[operation](bookingId)
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("returns not found for an unknown booking", async () => {
    const service = new BookingService();
    await expect(service.pickupBooking(12)).rejects.toMatchObject({
      statusCode: 404,
    });
  });

  it.each([
    BookingStatus.ACTIVE,
    BookingStatus.COMPLETED,
    BookingStatus.CANCELLED,
  ])("rejects pickup when booking is %s", async (status) => {
    seed(status);
    const service = new BookingService();

    await expect(service.pickupBooking(12)).rejects.toMatchObject({
      statusCode: 409,
    });
    expect(state.booking.status).toBe(status);
    expect(state.bike.status).toBe(BikeStatus.BOOKED);
  });

  it("returns an active booking and makes the bike available", async () => {
    seed(BookingStatus.ACTIVE);

    const service = new BookingService();
    const result = await service.returnBooking(12);

    expect(result.status).toBe(BookingStatus.COMPLETED);
    expect(bikeRepository.update).toHaveBeenCalledWith(
      { id: 7, status: BikeStatus.BOOKED },
      { status: BikeStatus.AVAILABLE }
    );
    expect(state.bike.status).toBe(BikeStatus.AVAILABLE);
  });

  it.each([
    BookingStatus.UPCOMING,
    BookingStatus.COMPLETED,
    BookingStatus.CANCELLED,
  ])("rejects return when booking is %s", async (status) => {
    const bikeStatus =
      status === BookingStatus.UPCOMING
        ? BikeStatus.BOOKED
        : BikeStatus.AVAILABLE;
    seed(status, bikeStatus);
    const service = new BookingService();

    await expect(service.returnBooking(12)).rejects.toMatchObject({
      statusCode: 409,
    });
    expect(state.booking.status).toBe(status);
    expect(state.bike.status).toBe(bikeStatus);
  });

  it.each([
    ["pickup", BookingStatus.UPCOMING, "pickupBooking"],
    ["return", BookingStatus.ACTIVE, "returnBooking"],
  ])(
    "rejects %s when its bike is missing",
    async (_action, status, operation) => {
      seed(status);
      state.bike = null;
      const service = new BookingService();

      await expect((service as any)[operation](12)).rejects.toMatchObject({
        statusCode: 409,
      });
      expect(state.booking.status).toBe(status);
    }
  );

  it.each([
    ["pickup", BookingStatus.UPCOMING, "pickupBooking"],
    ["return", BookingStatus.ACTIVE, "returnBooking"],
  ])(
    "rejects %s when its bike is not booked",
    async (_action, status, operation) => {
      seed(status, BikeStatus.AVAILABLE);
      const service = new BookingService();

      await expect((service as any)[operation](12)).rejects.toMatchObject({
        statusCode: 409,
      });
      expect(state.booking.status).toBe(status);
      expect(state.bike.status).toBe(BikeStatus.AVAILABLE);
    }
  );

  it.each([BookingStatus.UPCOMING, BookingStatus.ACTIVE])(
    "cancels an owned %s booking and releases its bike",
    async (status) => {
      seed(status);
      const service = new BookingService();

      const result = await service.cancelBooking(12, 2);

      expect(result.status).toBe(BookingStatus.CANCELLED);
      expect(state.bike.status).toBe(BikeStatus.AVAILABLE);
    }
  );

  it("rejects cancellation by another user and preserves state", async () => {
    seed();
    const service = new BookingService();

    await expect(service.cancelBooking(12, 99)).rejects.toMatchObject({
      statusCode: 403,
    });
    expect(state.booking.status).toBe(BookingStatus.UPCOMING);
    expect(state.bike.status).toBe(BikeStatus.BOOKED);
  });

  it("rejects cancellation after a terminal state", async () => {
    seed(BookingStatus.COMPLETED, BikeStatus.AVAILABLE);
    const service = new BookingService();

    await expect(service.cancelBooking(12, 2)).rejects.toMatchObject({
      statusCode: 409,
    });
    expect(state.booking.status).toBe(BookingStatus.COMPLETED);
  });

  it("rolls back the booking transition when the bike update fails", async () => {
    seed(BookingStatus.ACTIVE);
    bikeRepository.update.mockResolvedValueOnce({ affected: 0 });
    const service = new BookingService();

    await expect(service.returnBooking(12)).rejects.toMatchObject({
      statusCode: 409,
    });
    expect(state.booking.status).toBe(BookingStatus.ACTIVE);
    expect(state.bike.status).toBe(BikeStatus.BOOKED);
  });

  it("allows only one concurrent pickup and keeps the bike booked", async () => {
    seed();
    const service = new BookingService();

    const outcomes = await Promise.allSettled([
      service.pickupBooking(12),
      service.pickupBooking(12),
    ]);

    expect(outcomes.filter((outcome) => outcome.status === "fulfilled")).toHaveLength(1);
    expect(outcomes.filter((outcome) => outcome.status === "rejected")).toHaveLength(1);
    expect(state.booking.status).toBe(BookingStatus.ACTIVE);
    expect(state.bike.status).toBe(BikeStatus.BOOKED);
  });

  it("allows only one concurrent return and releases the bike once", async () => {
    seed(BookingStatus.ACTIVE);
    const service = new BookingService();

    const outcomes = await Promise.allSettled([
      service.returnBooking(12),
      service.returnBooking(12),
    ]);

    expect(outcomes.filter((outcome) => outcome.status === "fulfilled")).toHaveLength(1);
    expect(outcomes.filter((outcome) => outcome.status === "rejected")).toHaveLength(1);
    expect(state.booking.status).toBe(BookingStatus.COMPLETED);
    expect(state.bike.status).toBe(BikeStatus.AVAILABLE);
  });
});
