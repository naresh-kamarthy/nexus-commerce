import mongoose from "mongoose";
import { env } from "./env.js";
import { createLogger } from "@nexus/logger";

const log = createLogger("user-service");

export async function connectDb(): Promise<void> {
  mongoose.set("strictQuery", true);
  await mongoose.connect(env.mongoUri);
  log.info({ uri: env.mongoUri.replace(/\/\/.*@/, "//***@") }, "mongodb connected");
}

export async function disconnectDb(): Promise<void> {
  await mongoose.disconnect();
}
