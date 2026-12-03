import "reflect-metadata";
import { BookingStatus } from "../entities/Booking";
import { AppError } from "../errors/AppError";

jest.mock("../config/data-source", () => ({
  AppDataSource: {
    getRepository: jest.fn(),
    transaction: jest.fn(),
  },
}));

jest.mock("../services/QrCodeService", () => ({
  QrCodeService: jest.fn().mockImplementation(() => ({
    generateForBooking: jest.fn().mockResolvedValue("mock-qr"),
  })),
}));

import { AppDataSource } from "../config/data-source";
import { BookingService } from "../services/BookingService";

function makeBooking(overrides: Partial<{ id: number; status: BookingStatus; bikeId: number; userId: number }> = {}) {
  return { id: 1, status: BookingStatus.UPCOMING, bikeId: 10, userId: 5, ...overrides };
}

function mockTransactionWith(booking: ReturnType<typeof makeBooking> | null) {
  (AppDataSource.transaction as jest.Mock).mockImplementation(
    async (cb: (m: unknown) => Promise<unknown>) => {
      const manager = {
        findOne: jest.fn().mockResolvedValue(booking),
        save: jest.fn().mockImplementation(async (e: unknown) => e),
      };
      return cb(manager);
    }
  );
}

function makeRepoStub() {
  return { findOne: jest.fn(), find: jest.fn(), create: jest.fn(), save: jest.fn() };
}

// ---------------------------------------------------------------------------
// pickupBooking
// ---------------------------------------------------------------------------
describe("BookingService.pickupBooking", () => {
  let service: BookingService;

  beforeEach(() => {
    jest.clearAllMocks();
    (AppDataSource.getRepository as jest.Mock).mockReturnValue(makeRepoStub());
    service = new BookingService();
  });

  it("transitions UPCOMING to ACTIVE", async () => {
    mockTransactionWith(makeBooking({ status: BookingStatus.UPCOMING }));
    const result = await service.pickupBooking(1);
    expect(result).toMatchObject({ status: BookingStatus.ACTIVE });
  });

  it("throws 404 when booking does not exist", async () => {
    mockTransactionWith(null);
    await expect(service.pickupBooking(999)).rejects.toMatchObject({ statusCode: 404 });
  });

  it("throws 409 when booking is already ACTIVE (repeated pickup)", async () => {
    mockTransactionWith(makeBooking({ status: BookingStatus.ACTIVE }));
    await expect(service.pickupBooking(1)).rejects.toMatchObject({ statusCode: 409 });
  });

  it("throws 409 when booking is COMPLETED", async () => {
    mockTransactionWith(makeBooking({ status: BookingStatus.COMPLETED }));
    await expect(service.pickupBooking(1)).rejects.toMatchObject({ statusCode: 409 });
  });

  it("throws 409 when booking is CANCELLED", async () => {
    mockTransactionWith(makeBooking({ status: BookingStatus.CANCELLED }));
    await expect(service.pickupBooking(1)).rejects.toMatchObject({ statusCode: 409 });
  });

  it("throws 400 when bookingId is 0", async () => {
    await expect(service.pickupBooking(0)).rejects.toMatchObject({ statusCode: 400 });
  });

  it("error message includes current status for invalid transitions", async () => {
    mockTransactionWith(makeBooking({ status: BookingStatus.CANCELLED }));
    await expect(service.pickupBooking(1)).rejects.toMatchObject({
      message: expect.stringContaining("CANCELLED"),
    });
  });

  it("concurrency: second call sees ACTIVE and throws 409", async () => {
    let callCount = 0;
    (AppDataSource.transaction as jest.Mock).mockImplementation(async (cb: (m: unknown) => Promise<unknown>) => {
      callCount++;
      const status = callCount === 1 ? BookingStatus.UPCOMING : BookingStatus.ACTIVE;
      const manager = {
        findOne: jest.fn().mockResolvedValue(makeBooking({ status })),
        save: jest.fn().mockImplementation(async (e: unknown) => e),
      };
      return cb(manager);
    });
    const first = await service.pickupBooking(1);
    expect(first).toMatchObject({ status: BookingStatus.ACTIVE });
    await expect(service.pickupBooking(1)).rejects.toMatchObject({ statusCode: 409 });
  });
});

// ---------------------------------------------------------------------------
// returnBooking
// ---------------------------------------------------------------------------
describe("BookingService.returnBooking", () => {
  let service: BookingService;

  beforeEach(() => {
    jest.clearAllMocks();
    (AppDataSource.getRepository as jest.Mock).mockReturnValue(makeRepoStub());
    service = new BookingService();
  });

  it("transitions ACTIVE to COMPLETED", async () => {
    mockTransactionWith(makeBooking({ status: BookingStatus.ACTIVE }));
    const result = await service.returnBooking(1);
    expect(result).toMatchObject({ status: BookingStatus.COMPLETED });
  });

  it("throws 404 when booking does not exist", async () => {
    mockTransactionWith(null);
    await expect(service.returnBooking(999)).rejects.toMatchObject({ statusCode: 404 });
  });

  it("throws 409 when booking is already COMPLETED (repeated return)", async () => {
    mockTransactionWith(makeBooking({ status: BookingStatus.COMPLETED }));
    await expect(service.returnBooking(1)).rejects.toMatchObject({ statusCode: 409 });
  });

  it("throws 409 when booking is UPCOMING (not yet picked up)", async () => {
    mockTransactionWith(makeBooking({ status: BookingStatus.UPCOMING }));
    await expect(service.returnBooking(1)).rejects.toMatchObject({ statusCode: 409 });
  });

  it("throws 409 when booking is CANCELLED", async () => {
    mockTransactionWith(makeBooking({ status: BookingStatus.CANCELLED }));
    await expect(service.returnBooking(1)).rejects.toMatchObject({ statusCode: 409 });
  });

  it("throws 400 when bookingId is 0", async () => {
    await expect(service.returnBooking(0)).rejects.toMatchObject({ statusCode: 400 });
  });

  it("error message includes current status for invalid transitions", async () => {
    mockTransactionWith(makeBooking({ status: BookingStatus.UPCOMING }));
    await expect(service.returnBooking(1)).rejects.toMatchObject({
      message: expect.stringContaining("UPCOMING"),
    });
  });

  it("concurrency: second call sees COMPLETED and throws 409", async () => {
    let callCount = 0;
    (AppDataSource.transaction as jest.Mock).mockImplementation(async (cb: (m: unknown) => Promise<unknown>) => {
      callCount++;
      const status = callCount === 1 ? BookingStatus.ACTIVE : BookingStatus.COMPLETED;
      const manager = {
        findOne: jest.fn().mockResolvedValue(makeBooking({ status })),
        save: jest.fn().mockImplementation(async (e: unknown) => e),
      };
      return cb(manager);
    });
    const first = await service.returnBooking(1);
    expect(first).toMatchObject({ status: BookingStatus.COMPLETED });
    await expect(service.returnBooking(1)).rejects.toMatchObject({ statusCode: 409 });
  });
});

// ---------------------------------------------------------------------------
// AppError
// ---------------------------------------------------------------------------
describe("AppError", () => {
  it("carries the provided statusCode", () => {
    const err = new AppError("not found", 404);
    expect(err.statusCode).toBe(404);
    expect(err.message).toBe("not found");
  });

  it("defaults statusCode to 400", () => {
    const err = new AppError("bad input");
    expect(err.statusCode).toBe(400);
  });
});
