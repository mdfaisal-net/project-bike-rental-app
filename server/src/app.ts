import "reflect-metadata";
import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.routes";
import bikeRoutes from "./routes/bike.routes";
import bookingRoutes from "./routes/booking.routes";
import { errorMiddleware } from "./middleware/error.middleware";

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
    })
  );
  app.use(express.json());

  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

  app.use("/api/auth", authRoutes);
  app.use("/api/bikes", bikeRoutes);
  app.use("/api/bookings", bookingRoutes);

  app.use(errorMiddleware);

  return app;
}
