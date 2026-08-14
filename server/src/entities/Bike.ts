import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToMany,
} from "typeorm";
import { Booking } from "./Booking";

export enum BikeStatus {
  AVAILABLE = "AVAILABLE",
  BOOKED = "BOOKED",
  MAINTENANCE = "MAINTENANCE",
}

@Entity({ name: "bikes" })
export class Bike {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  name!: string;

  @Column()
  model!: string;

  @Column()
  type!: string; // e.g. Mountain, Road, Electric, Scooter

  @Column({ nullable: true })
  imageUrl!: string;

  @Column("decimal", { precision: 10, scale: 2 })
  basePrice!: number;

  @Column("decimal", { precision: 10, scale: 2 })
  pricePerHour!: number;

  @Column()
  location!: string;

  @Column({ type: "varchar", default: BikeStatus.AVAILABLE })
  status!: BikeStatus;

  @CreateDateColumn()
  createdAt!: Date;

  @OneToMany(() => Booking, (booking) => booking.bike)
  bookings!: Booking[];
}
