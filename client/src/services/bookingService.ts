import { api } from "./api";
import type { Booking } from "../types";
import { parseBookingIdInput } from "./bookingId";

export { parseBookingIdInput };

export const bookingService = {
  async create(bikeId: number, hours: number): Promise<Booking> {
    const { data } = await api.post<Booking>("/bookings", { bikeId, hours });
    return data;
  },

  async getById(id: number): Promise<Booking> {
    const { data } = await api.get<Booking>(`/bookings/${id}`);
    return data;
  },

  async history(): Promise<Booking[]> {
    const { data } = await api.get<Booking[]>("/bookings/history");
    return data;
  },

  async upcoming(): Promise<Booking[]> {
    const { data } = await api.get<Booking[]>("/bookings/upcoming");
    return data;
  },

  async cancel(id: number): Promise<Booking> {
    const { data } = await api.put<Booking>(`/bookings/${id}/cancel`);
    return data;
  },

  async pickup(id: number): Promise<Booking> {
    const { data } = await api.put<Booking>(`/bookings/${id}/pickup`);
    return data;
  },

  async returnBike(id: number): Promise<Booking> {
    const { data } = await api.put<Booking>(`/bookings/${id}/return`);
    return data;
  },
};

