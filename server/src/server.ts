import * as dotenv from "dotenv";
dotenv.config();

import { AppDataSource } from "./config/data-source";
import { createApp } from "./app";

const PORT = process.env.PORT || 4000;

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
