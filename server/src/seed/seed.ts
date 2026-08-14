import * as dotenv from "dotenv";
dotenv.config();

import bcrypt from "bcryptjs";
import { AppDataSource } from "../config/data-source";
import { User, UserRole } from "../entities/User";
import { Bike, BikeStatus } from "../entities/Bike";

const SAMPLE_BIKES: Partial<Bike>[] = [
  {
    name: "Trailblazer 500",
    model: "TB-500",
    type: "Mountain",
    imageUrl: "https://images.unsplash.com/photo-1576435728678-68d0fbf94e91?w=600",
    basePrice: 5,
    pricePerHour: 3,
    location: "Downtown Station",
    status: BikeStatus.AVAILABLE,
  },
  {
    name: "CityCruiser",
    model: "CC-100",
    type: "City",
    imageUrl: "https://images.unsplash.com/photo-1502744688674-c619d1586c9e?w=600",
    basePrice: 3,
    pricePerHour: 2,
    location: "Central Park Station",
    status: BikeStatus.AVAILABLE,
  },
  {
    name: "VoltRide E1",
    model: "VR-E1",
    type: "Electric",
    imageUrl: "https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=600",
    basePrice: 8,
    pricePerHour: 5,
    location: "Downtown Station",
    status: BikeStatus.AVAILABLE,
  },
  {
    name: "RoadRunner Pro",
    model: "RR-PRO",
    type: "Road",
    imageUrl: "https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=600",
    basePrice: 6,
    pricePerHour: 4,
    location: "Riverside Station",
    status: BikeStatus.AVAILABLE,
  },
  {
    name: "Explorer Hybrid",
    model: "EH-200",
    type: "Hybrid",
    imageUrl: "https://images.unsplash.com/photo-1511994298241-608e28f14fde?w=600",
    basePrice: 4,
    pricePerHour: 2.5,
    location: "Central Park Station",
    status: BikeStatus.AVAILABLE,
  },
  {
    name: "VoltRide E2",
    model: "VR-E2",
    type: "Electric",
    imageUrl: "https://images.unsplash.com/photo-1558981806-ec527fa84c39?w=600",
    basePrice: 8,
    pricePerHour: 5,
    location: "Riverside Station",
    status: BikeStatus.MAINTENANCE,
  },
];

async function seed() {
  await AppDataSource.initialize();

  const userRepo = AppDataSource.getRepository(User);
  const bikeRepo = AppDataSource.getRepository(Bike);

  const adminEmail = "admin@bikerental.com";
  const existingAdmin = await userRepo.findOne({ where: { email: adminEmail } });
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash("Admin@123", 10);
    const admin = userRepo.create({
      name: "System Admin",
      email: adminEmail,
      passwordHash,
      role: UserRole.ADMIN,
    });
    await userRepo.save(admin);
    console.log(`Seeded admin user: ${adminEmail} / Admin@123`);
  } else {
    console.log("Admin user already exists, skipping.");
  }

  const existingBikeCount = await bikeRepo.count();
  if (existingBikeCount === 0) {
    const bikes = bikeRepo.create(SAMPLE_BIKES as Bike[]);
    await bikeRepo.save(bikes);
    console.log(`Seeded ${bikes.length} sample bikes.`);
  } else {
    console.log("Bikes already exist, skipping.");
  }

  await AppDataSource.destroy();
  console.log("Seeding complete.");
}

seed().catch((error) => {
  console.error("Seeding failed", error);
  process.exit(1);
});
