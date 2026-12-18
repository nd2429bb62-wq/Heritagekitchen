import "dotenv/config";
import mongoose from "mongoose";
import { createApp } from "./app.js";
import { connectDatabase } from "./db.js";

const port = Number(process.env.PORT || 3000);

async function start() {
  await connectDatabase(process.env.MONGODB_URI);
  const app = createApp();
  app.listen(port, () => {
    console.log(`Heritage Kitchen backend listening on http://localhost:${port}`);
  });
}

start().catch(error => {
  console.error(error.message);
  process.exit(1);
});

process.on("SIGINT", async () => {
  await mongoose.disconnect();
  process.exit(0);
});
