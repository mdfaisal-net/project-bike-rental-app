export const UserRole = {
  USER: "USER",
  ADMIN: "ADMIN",
} as const;
export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export const BikeStatus = {
  AVAILABLE: "AVAILABLE",
  BOOKED: "BOOKED",
  MAINTENANCE: "MAINTENANCE",
} as const;
export type BikeStatus = (typeof BikeStatus)[keyof typeof BikeStatus];

export interface Bike {
  id: number;
  name: string;
  model: string;
  type: string;
  imageUrl: string;
  basePrice: number;
  pricePerHour: number;
  location: string;
  status: BikeStatus;
  createdAt: string;
}

export const BookingStatus = {
  UPCOMING: "UPCOMING",
  ACTIVE: "ACTIVE",
  COMPLETED: "COMPLETED",
  CANCELLED: "CANCELLED",
} as const;
export type BookingStatus = (typeof BookingStatus)[keyof typeof BookingStatus];

export interface Booking {
  id: number;
  userId: number;
  bikeId: number;
  bike?: Bike;
  startTime: string;
  hours: number;
  totalPrice: number;
  status: BookingStatus;
  qrCodeBase64: string | null;
  createdAt: string;
}

export function bikeDisplayName(booking: Pick<Booking, "bike">): string {
  return booking.bike?.name ?? "Unknown bike";
}
