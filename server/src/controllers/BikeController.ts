import { Request, Response } from "express";
import { BikeService } from "../services/BikeService";
import { BikeStatus } from "../entities/Bike";

export class BikeController {
  private bikeService: BikeService;

  constructor() {
    this.bikeService = new BikeService();
  }

  search = async (req: Request, res: Response) => {
    const { q, type, location, status } = req.query;
    const bikes = await this.bikeService.search({
      q: q as string | undefined,
      type: type as string | undefined,
      location: location as string | undefined,
      status: status as BikeStatus | undefined,
    });
    res.status(200).json(bikes);
  };

  getStatuses = async (_req: Request, res: Response) => {
    const statuses = await this.bikeService.getStatuses();
    res.status(200).json(statuses);
  };

  getById = async (req: Request, res: Response) => {
    const bike = await this.bikeService.getById(Number(req.params.id));
    res.status(200).json(bike);
  };

  create = async (req: Request, res: Response) => {
    const bike = await this.bikeService.create(req.body);
    res.status(201).json(bike);
  };

  update = async (req: Request, res: Response) => {
    const bike = await this.bikeService.update(Number(req.params.id), req.body);
    res.status(200).json(bike);
  };

  remove = async (req: Request, res: Response) => {
    await this.bikeService.delete(Number(req.params.id));
    res.status(204).send();
  };
}
