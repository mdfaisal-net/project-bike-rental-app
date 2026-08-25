import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";

const dbFile = path.join(os.tmpdir(), `bike-rental-test-${process.pid}.sqlite`);
process.env.DB_PATH = dbFile;

require("reflect-metadata");
const { AppDataSource } = require("../config/data-source") as typeof import("../config/data-source");
const { User, UserRole } = require("../entities/User") as typeof import("../entities/User");
const { Bike, BikeStatus } = require("../entities/Bike") as typeof import("../entities/Bike");
const { Booking, BookingStatus } = require("../entities/Booking") as typeof import("../entities/Booking");
const { BookingService } = require("./BookingService") as typeof import("./BookingService");
const { AppError } = require("../errors/AppError") as typeof import("../errors/AppError");

function statusOf(err: unknown): number {
  if (err instanceof AppError) {
    return err.statusCode;
  }
  throw err;
}

describe("BookingService lifecycle", () => {
  let service: BookingService;
  let owner: User;
  let other: User;
  let admin: User;

  before(async () => {
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
    }
  });

  after(async () => {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
    for (const suffix of ["", "-wal", "-shm"]) {
      const file = dbFile + suffix;
      if (fs.existsSync(file)) {
        fs.unlinkSync(file);
      }
    }
  });

  beforeEach(async () => {
    await AppDataSource.getRepository(Booking).clear();
    await AppDataSource.getRepository(Bike).clear();
    await AppDataSource.getRepository(User).clear();
    service = new BookingService();

    const users = AppDataSource.getRepository(User);
    owner = await users.save(
      users.create({
        name: "Owner",
        email: "owner@test.com",
        passwordHash: "x",
        role: UserRole.USER,
      })
    );
    other = await users.save(
      users.create({
        name: "Other",
        email: "other@test.com",
        passwordHash: "x",
        role: UserRole.USER,
      })
    );
    admin = await users.save(
      users.create({
        name: "Admin",
        email: "admin@test.com",
        passwordHash: "x",
        role: UserRole.ADMIN,
      })
    );
  });

  async function availableBike(status = BikeStatus.AVAILABLE): Promise<Bike> {
    const bikes = AppDataSource.getRepository(Bike);
    return bikes.save(
      bikes.create({
        name: "Test Bike",
        model: "TB-1",
        type: "City",
        imageUrl: "",
        basePrice: 5,
        pricePerHour: 2,
        location: "Station",
        status,
      })
    );
  }

  async function book(): Promise<{ booking: Awaited<ReturnType<BookingService["createBooking"]>>; bike: Bike }> {
    const bike = await availableBike();
    const booking = await service.createBooking(owner.id, { bikeId: bike.id, hours: 2 });
    return { booking, bike };
  }

  it("owner check-in: UPCOMING to ACTIVE, bike stays BOOKED", async () => {
    const { booking, bike } = await book();
    const result = await service.checkIn(booking.id, owner.id, UserRole.USER);
    const bikeAfter = await AppDataSource.getRepository(Bike).findOneByOrFail({ id: bike.id });
    assert.equal(result.status, BookingStatus.ACTIVE);
    assert.equal(bikeAfter.status, BikeStatus.BOOKED);
  });

  it("owner check-out: ACTIVE to COMPLETED, bike AVAILABLE", async () => {
    const { booking, bike } = await book();
    await service.checkIn(booking.id, owner.id, UserRole.USER);
    const result = await service.checkOut(booking.id, owner.id, UserRole.USER);
    const bikeAfter = await AppDataSource.getRepository(Bike).findOneByOrFail({ id: bike.id });
    assert.equal(result.status, BookingStatus.COMPLETED);
    assert.equal(bikeAfter.status, BikeStatus.AVAILABLE);
    const history = await service.getHistory(owner.id);
    assert.equal(history.some((b) => b.id === booking.id), true);
  });

  it("admin can check-in and check-out a booking they do not own", async () => {
    const { booking } = await book();
    const checkedIn = await service.checkIn(booking.id, admin.id, UserRole.ADMIN);
    assert.equal(checkedIn.status, BookingStatus.ACTIVE);
    const checkedOut = await service.checkOut(booking.id, admin.id, UserRole.ADMIN);
    assert.equal(checkedOut.status, BookingStatus.COMPLETED);
  });

  it("second check-in while ACTIVE is a no-op", async () => {
    const { booking } = await book();
    await service.checkIn(booking.id, owner.id, UserRole.USER);
    const again = await service.checkIn(booking.id, owner.id, UserRole.USER);
    assert.equal(again.status, BookingStatus.ACTIVE);
  });

  it("second check-out while COMPLETED is a no-op", async () => {
    const { booking } = await book();
    await service.checkIn(booking.id, owner.id, UserRole.USER);
    await service.checkOut(booking.id, owner.id, UserRole.USER);
    const again = await service.checkOut(booking.id, owner.id, UserRole.USER);
    assert.equal(again.status, BookingStatus.COMPLETED);
  });

  it("cancel while ACTIVE frees the bike", async () => {
    const { booking, bike } = await book();
    await service.checkIn(booking.id, owner.id, UserRole.USER);
    const cancelled = await service.cancelBooking(booking.id, owner.id, UserRole.USER);
    const bikeAfter = await AppDataSource.getRepository(Bike).findOneByOrFail({ id: bike.id });
    assert.equal(cancelled.status, BookingStatus.CANCELLED);
    assert.equal(bikeAfter.status, BikeStatus.AVAILABLE);
  });

  it("check-in when bike is MAINTENANCE leaves bike status unchanged", async () => {
    const { booking, bike } = await book();
    bike.status = BikeStatus.MAINTENANCE;
    await AppDataSource.getRepository(Bike).save(bike);
    const result = await service.checkIn(booking.id, owner.id, UserRole.USER);
    const bikeAfter = await AppDataSource.getRepository(Bike).findOneByOrFail({ id: bike.id });
    assert.equal(result.status, BookingStatus.ACTIVE);
    assert.equal(bikeAfter.status, BikeStatus.MAINTENANCE);
  });

  it("check-out when bike row is missing still completes the booking", async () => {
    const { booking } = await book();
    await service.checkIn(booking.id, owner.id, UserRole.USER);
    const bikes = AppDataSource.getRepository(Bike);
    const originalFind = bikes.findOne.bind(bikes);
    bikes.findOne = (async () => null) as typeof bikes.findOne;
    try {
      const result = await service.checkOut(booking.id, owner.id, UserRole.USER);
      assert.equal(result.status, BookingStatus.COMPLETED);
    } finally {
      bikes.findOne = originalFind;
    }
  });

  it("unknown booking id is 404", async () => {
    await assert.rejects(
      () => service.getById(99999, owner.id, UserRole.USER),
      (err: unknown) => statusOf(err) === 404
    );
  });

  it("non-owner non-admin is 403", async () => {
    const { booking } = await book();
    await assert.rejects(
      () => service.getById(booking.id, other.id, UserRole.USER),
      (err: unknown) => statusOf(err) === 403
    );
  });

  it("admin can cancel a booking they do not own and the bike is freed", async () => {
    const { booking, bike } = await book();
    await service.checkIn(booking.id, owner.id, UserRole.USER);
    const cancelled = await service.cancelBooking(booking.id, admin.id, UserRole.ADMIN);
    const bikeAfter = await AppDataSource.getRepository(Bike).findOneByOrFail({ id: bike.id });
    assert.equal(cancelled.status, BookingStatus.CANCELLED);
    assert.equal(bikeAfter.status, BikeStatus.AVAILABLE);
  });

  it("non-owner non-admin check-in and check-out are 403", async () => {
    const { booking } = await book();
    await assert.rejects(
      () => service.checkIn(booking.id, other.id, UserRole.USER),
      (err: unknown) => statusOf(err) === 403
    );
    await assert.rejects(
      () => service.checkOut(booking.id, other.id, UserRole.USER),
      (err: unknown) => statusOf(err) === 403
    );
  });

  it("check-out while CANCELLED is 400", async () => {
    const { booking } = await book();
    await service.cancelBooking(booking.id, owner.id, UserRole.USER);
    await assert.rejects(
      () => service.checkOut(booking.id, owner.id, UserRole.USER),
      (err: unknown) => statusOf(err) === 400
    );
  });

  it("serialized booking does not include passwordHash", async () => {
    const { booking } = await book();
    const loaded = await service.getById(booking.id, admin.id, UserRole.ADMIN);
    const json = JSON.parse(JSON.stringify(loaded)) as { user?: { passwordHash?: string } };
    assert.equal("passwordHash" in (json.user ?? {}), false);
  });

  it("invalid booking id is 400", () => {
    for (const raw of ["abc", "0", "", undefined]) {
      assert.throws(() => service.parseBookingId(raw), (err: unknown) => statusOf(err) === 400);
    }
  });

  it("check-out while UPCOMING is 400", async () => {
    const { booking } = await book();
    await assert.rejects(
      () => service.checkOut(booking.id, owner.id, UserRole.USER),
      (err: unknown) => statusOf(err) === 400
    );
  });

  it("check-in while CANCELLED or COMPLETED is 400", async () => {
    const first = await book();
    await service.cancelBooking(first.booking.id, owner.id, UserRole.USER);
    await assert.rejects(
      () => service.checkIn(first.booking.id, owner.id, UserRole.USER),
      (err: unknown) => statusOf(err) === 400
    );

    const second = await book();
    await service.checkIn(second.booking.id, owner.id, UserRole.USER);
    await service.checkOut(second.booking.id, owner.id, UserRole.USER);
    await assert.rejects(
      () => service.checkIn(second.booking.id, owner.id, UserRole.USER),
      (err: unknown) => statusOf(err) === 400
    );
  });
});
