export enum UserRole {
  USER = "USER",
  ADMIN = "ADMIN",
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export enum BikeStatus {
  AVAILABLE = "AVAILABLE",
  BOOKED = "BOOKED",
  MAINTENANCE = "MAINTENANCE",
}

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

export enum BookingStatus {
  UPCOMING = "UPCOMING",
  ACTIVE = "ACTIVE",
  COMPLETED = "COMPLETED",
  CANCELLED = "CANCELLED",
}

export interface Booking {
  id: number;
  userId: number;
  bikeId: number;
  bike: Bike;
  startTime: string;
  hours: number;
  totalPrice: number;
  status: BookingStatus;
  qrCodeBase64: string | null;
  createdAt: string;
}
