import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from "typeorm";
import { User } from "./User";
import { Bike } from "./Bike";

export enum BookingStatus {
  UPCOMING = "UPCOMING",
  ACTIVE = "ACTIVE",
  COMPLETED = "COMPLETED",
  CANCELLED = "CANCELLED",
}

@Entity({ name: "bookings" })
export class Booking {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => User, (user) => user.bookings, { eager: true })
  @JoinColumn({ name: "userId" })
  user!: User;

  @Column()
  userId!: number;

  @ManyToOne(() => Bike, (bike) => bike.bookings, { eager: true })
  @JoinColumn({ name: "bikeId" })
  bike!: Bike;

  @Column()
  bikeId!: number;

  @Column()
  startTime!: Date;

  @Column("decimal", { precision: 10, scale: 2 })
  hours!: number;

  @Column("decimal", { precision: 10, scale: 2 })
  totalPrice!: number;

  @Column({ type: "varchar", default: BookingStatus.UPCOMING })
  status!: BookingStatus;

  @Column("text", { nullable: true })
  qrCodeBase64!: string | null;

  @CreateDateColumn()
  createdAt!: Date;
}
