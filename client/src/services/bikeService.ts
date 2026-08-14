import { api } from "./api";
import { BikeStatus } from "../types";
import type { Bike } from "../types";

export interface BikeSearchParams {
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

export const bikeService = {
  async search(params: BikeSearchParams = {}): Promise<Bike[]> {
    const { data } = await api.get<Bike[]>("/bikes", { params });
    return data;
  },

  async getById(id: number): Promise<Bike> {
    const { data } = await api.get<Bike>(`/bikes/${id}`);
    return data;
  },

  async getStatuses(): Promise<Record<number, BikeStatus>> {
    const { data } = await api.get<Record<number, BikeStatus>>("/bikes/status");
    return data;
  },

  async create(input: BikeInput): Promise<Bike> {
    const { data } = await api.post<Bike>("/bikes", input);
    return data;
  },

  async update(id: number, input: Partial<BikeInput>): Promise<Bike> {
    const { data } = await api.put<Bike>(`/bikes/${id}`, input);
    return data;
  },

  async remove(id: number): Promise<void> {
    await api.delete(`/bikes/${id}`);
  },
};
