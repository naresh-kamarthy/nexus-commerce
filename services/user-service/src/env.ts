import { config } from "dotenv";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

for (const p of [resolve(process.cwd(), ".env"), resolve(process.cwd(), "../../.env")]) {
  if (existsSync(p)) config({ path: p });
}

export const env = {
  port: Number(process.env.PORT ?? 4102),
  mongoUri: process.env.MONGO_URI ?? "mongodb://localhost:27017/user_db?replicaSet=rs0",
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET ?? "dev-access-secret-change-me-32chars",
  jwtIssuer: process.env.JWT_ISSUER ?? "nexus-auth",
  jwtAudience: process.env.JWT_AUDIENCE ?? "nexus-platform",
  internalSecret: process.env.INTERNAL_SERVICE_SECRET ?? "dev-internal-secret",
  nodeEnv: process.env.NODE_ENV ?? "development",
} as const;
