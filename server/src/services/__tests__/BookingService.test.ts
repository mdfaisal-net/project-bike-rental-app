import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { BookingService } from "../BookingService";
import { Booking, BookingStatus } from "../../entities/Booking";
import { Bike, BikeStatus } from "../../entities/Bike";
import { AppError } from "../../errors/AppError";
import { AppDataSource } from "../../config/data-source";

function fakeRepo<T extends { id: number }>(items: T[]) {
  return {
    async findOne({ where }: { where: { id: number } }): Promise<T | null> {
      return items.find((item) => item.id === where.id) ?? null;
    },
    async save(entity: T): Promise<T> {
      const index = items.findIndex((item) => item.id === entity.id);
      if (index >= 0) items[index] = entity;
      else items.push(entity);
      return entity;
    },
  };
}

function makeService(bookings: Booking[], bikes: Bike[]): BookingService {
  const service = Object.create(BookingService.prototype) as any;
  service.bookingRepository = fakeRepo(bookings);
  service.bikeRepository = fakeRepo(bikes);
  return service as BookingService;
}

function makeFixtures(
  status: BookingStatus,
  bikeStatus: BikeStatus = BikeStatus.BOOKED,
): { booking: Booking; bike: Bike } {
  const bike = { id: 10, status: bikeStatus } as Bike;
  const booking = {
    id: 1,
    userId: 2,
    bikeId: bike.id,
    bike,
    status,
  } as unknown as Booking;
  return { booking, bike };
}

async function assertAppError(
  promise: Promise<unknown>,
  statusCode: number,
): Promise<void> {
  await assert.rejects(promise, (err: unknown) => {
    assert.ok(err instanceof AppError);
    assert.equal((err as AppError).statusCode, statusCode);
    return true;
  });
}

async function withFakeTransaction<T>(
  bookings: Booking[],
  bikes: Bike[],
  run: () => Promise<T>,
): Promise<T> {
  const bookingRepo = fakeRepo(bookings);
  const bikeRepo = fakeRepo(bikes);
  const original = AppDataSource.transaction;
  (AppDataSource as any).transaction = async (cb: any) =>
    cb({
      getRepository: (entity: unknown) =>
        entity === Booking ? bookingRepo : bikeRepo,
    });
  try {
    return await run();
  } finally {
    (AppDataSource as any).transaction = original;
  }
}

describe("BookingService pickup/return lifecycle", () => {
  it("pickup transitions UPCOMING booking to ACTIVE and leaves bike BOOKED", async () => {
    const { booking, bike } = makeFixtures(BookingStatus.UPCOMING, BikeStatus.BOOKED);
    const service = makeService([booking], [bike]);

    const result = await service.pickupBooking(booking.id);

    assert.equal(result.status, BookingStatus.ACTIVE);
    assert.equal(bike.status, BikeStatus.BOOKED);
  });

  it("return transitions ACTIVE booking to COMPLETED and BOOKED bike to AVAILABLE (DR-3)", async () => {
    const { booking, bike } = makeFixtures(BookingStatus.ACTIVE, BikeStatus.BOOKED);
    await withFakeTransaction([booking], [bike], async () => {
      const service = makeService([booking], [bike]);
      const result = await service.returnBooking(booking.id);
      assert.equal(result.status, BookingStatus.COMPLETED);
      assert.equal(bike.status, BikeStatus.AVAILABLE);
      assert.equal(result.bike.status, BikeStatus.AVAILABLE);
    });
  });

  it("return preserves MAINTENANCE bike status (DR-1 edge case)", async () => {
    const { booking, bike } = makeFixtures(
      BookingStatus.ACTIVE,
      BikeStatus.MAINTENANCE,
    );
    await withFakeTransaction([booking], [bike], async () => {
      const service = makeService([booking], [bike]);
      const result = await service.returnBooking(booking.id);
      assert.equal(result.status, BookingStatus.COMPLETED);
      assert.equal(bike.status, BikeStatus.MAINTENANCE);
    });
  });

  it("rejects invalid booking IDs with 400 (DR-2)", async () => {
    const { booking, bike } = makeFixtures(BookingStatus.UPCOMING);
    const service = makeService([booking], [bike]);

    for (const badId of [0, -1, 1.5, NaN]) {
      await assertAppError(service.pickupBooking(badId), 400);
      await assertAppError(service.returnBooking(badId), 400);
    }
  });

  it("returns 404 for a missing booking on pickup and return", async () => {
    const service = makeService([], []);
    await assertAppError(service.pickupBooking(999), 404);

    await withFakeTransaction([], [], async () => {
      await assertAppError(service.returnBooking(999), 404);
    });
  });

  it("rejects pickup from non-UPCOMING states with 409", async () => {
    for (const status of [
      BookingStatus.ACTIVE,
      BookingStatus.COMPLETED,
      BookingStatus.CANCELLED,
    ]) {
      const { booking, bike } = makeFixtures(status);
      const service = makeService([booking], [bike]);
      await assertAppError(service.pickupBooking(booking.id), 409);
    }
  });

  it("rejects return from non-ACTIVE states with 409", async () => {
    for (const status of [
      BookingStatus.UPCOMING,
      BookingStatus.COMPLETED,
      BookingStatus.CANCELLED,
    ]) {
      const { booking, bike } = makeFixtures(status);
      await withFakeTransaction([booking], [bike], async () => {
        const service = makeService([booking], [bike]);
        await assertAppError(service.returnBooking(booking.id), 409);
      });
    }
  });
});
