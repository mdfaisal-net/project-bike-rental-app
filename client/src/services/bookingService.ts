import { api } from "./api";
import type { Booking } from "../types";

export interface QrPayload {
  bookingId: number;
}

export const BOOKING_LIFECYCLE_UPDATED_EVENT = "booking-lifecycle-updated";

function identifierBody(
  identifier: number | QrPayload
): { bookingId: number } | { qrPayload: QrPayload } {
  return typeof identifier === "number"
    ? { bookingId: identifier }
    : { qrPayload: identifier };
}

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

  async pickup(identifier: number | QrPayload): Promise<Booking> {
    const { data } = await api.post<Booking>(
      "/bookings/pickup",
      identifierBody(identifier)
    );
    window.dispatchEvent(new Event(BOOKING_LIFECYCLE_UPDATED_EVENT));
    return data;
  },

  async return(identifier: number | QrPayload): Promise<Booking> {
    const { data } = await api.post<Booking>(
      "/bookings/return",
      identifierBody(identifier)
    );
    window.dispatchEvent(new Event(BOOKING_LIFECYCLE_UPDATED_EVENT));
    return data;
  },
};
