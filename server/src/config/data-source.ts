import "reflect-metadata";
import * as dotenv from "dotenv";
import * as path from "path";
import { DataSource } from "typeorm";
import { User } from "../entities/User";
import { Bike } from "../entities/Bike";
import { Booking } from "../entities/Booking";

dotenv.config();

const dbPath = process.env.DB_PATH || "./data/bike-rental.sqlite";

export const AppDataSource = new DataSource({
  type: "better-sqlite3",
  database: path.resolve(process.cwd(), dbPath),
  synchronize: true,
  logging: false,
  entities: [User, Bike, Booking],
});
