import { Repository } from "typeorm";
import { AppDataSource } from "../config/data-source";
import { Bike, BikeStatus } from "../entities/Bike";
import { AppError } from "../errors/AppError";

export interface BikeSearchFilters {
  q?: string;
  type?: string;
  location?: string;
  status?: BikeStatus;
}

export interface BikeInput {
  name: string;
  model: string;
  type: string;
  imageUrl?: string;
  basePrice: number;
  pricePerHour: number;
  location: string;
  status?: BikeStatus;
}

export class BikeService {
  private bikeRepository: Repository<Bike>;

  constructor() {
    this.bikeRepository = AppDataSource.getRepository(Bike);
  }

  async search(filters: BikeSearchFilters): Promise<Bike[]> {
    const qb = this.bikeRepository.createQueryBuilder("bike");

    if (filters.q) {
      qb.andWhere(
        "(LOWER(bike.name) LIKE :q OR LOWER(bike.model) LIKE :q OR LOWER(bike.type) LIKE :q)",
        { q: `%${filters.q.toLowerCase()}%` }
      );
    }
    if (filters.type) {
      qb.andWhere("LOWER(bike.type) = LOWER(:type)", { type: filters.type });
    }
    if (filters.location) {
      qb.andWhere("LOWER(bike.location) = LOWER(:location)", {
        location: filters.location,
      });
    }
    if (filters.status) {
      qb.andWhere("bike.status = :status", { status: filters.status });
    }

    qb.orderBy("bike.createdAt", "DESC");
    return qb.getMany();
  }

  async getById(id: number): Promise<Bike> {
    const bike = await this.bikeRepository.findOne({ where: { id } });
    if (!bike) {
      throw new AppError("Bike not found", 404);
    }
    return bike;
  }

  /** Lightweight id -> status map used by the client for polling occupancy updates. */
  async getStatuses(): Promise<Record<number, BikeStatus>> {
    const bikes = await this.bikeRepository.find({
      select: ["id", "status"],
    });
    return bikes.reduce<Record<number, BikeStatus>>((acc, bike) => {
      acc[bike.id] = bike.status;
      return acc;
    }, {});
  }

  async create(input: BikeInput): Promise<Bike> {
    this.validateInput(input);
    const bike = this.bikeRepository.create({
      ...input,
      status: input.status || BikeStatus.AVAILABLE,
    });
    return this.bikeRepository.save(bike);
  }

  async update(id: number, input: Partial<BikeInput>): Promise<Bike> {
    const bike = await this.getById(id);
    Object.assign(bike, input);
    return this.bikeRepository.save(bike);
  }

  async delete(id: number): Promise<void> {
    const bike = await this.getById(id);
    await this.bikeRepository.remove(bike);
  }

  private validateInput(input: BikeInput) {
    if (!input.name || !input.model || !input.type || !input.location) {
      throw new AppError(
        "name, model, type and location are required",
        400
      );
    }
    if (input.basePrice == null || input.basePrice < 0) {
      throw new AppError("basePrice must be a non-negative number", 400);
    }
    if (input.pricePerHour == null || input.pricePerHour < 0) {
      throw new AppError("pricePerHour must be a non-negative number", 400);
    }
  }
}
