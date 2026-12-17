import * as dotenv from "dotenv";
dotenv.config();

import { AppDataSource } from "./config/data-source";
import { createApp } from "./app";
import { getJwtSecret } from "./config/auth";

const PORT = process.env.PORT || 4000;

try {
  getJwtSecret();
} catch (error) {
  console.error(error instanceof Error ? error.message : "Invalid JWT configuration");
  process.exit(1);
}

AppDataSource.initialize()
  .then(() => {
    console.log("Database connected (SQLite via TypeORM)");
    const app = createApp();
    app.listen(PORT, () => {
      console.log(`Bike rental API listening on http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error("Failed to initialize database connection", error);
    process.exit(1);
  });
