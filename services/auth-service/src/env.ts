import { config } from "dotenv";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

// Load repo-root .env when running via tsx/pnpm from the service dir.
for (const p of [resolve(process.cwd(), ".env"), resolve(process.cwd(), "../../.env")]) {
  if (existsSync(p)) config({ path: p });
}

function serviceMongoUri(dbName: string): string {
  const base = process.env.MONGO_URI ?? "mongodb://localhost:27017";
  const uri = base.split("?")[0] ?? base;
  const qs = base.includes("replicaSet=") ? "?replicaSet=rs0" : "";
  return `${uri.replace(/\/[^/]+$/, "")}/${dbName}${qs}`;
}

export const env = {
  port: Number(process.env.PORT ?? 4101),
  mongoUri: serviceMongoUri("auth_db"),
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET ?? "dev-access-secret-change-me-32chars",
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET ?? "dev-refresh-secret-change-me-32chars",
  jwtIssuer: process.env.JWT_ISSUER ?? "nexus-auth",
  jwtAudience: process.env.JWT_AUDIENCE ?? "nexus-platform",
  accessTtl: process.env.JWT_ACCESS_TTL ?? "15m",
  refreshTtlDays: Number(process.env.JWT_REFRESH_TTL_DAYS ?? 30),
  loginMaxFailedAttempts: Number(process.env.LOGIN_MAX_FAILED_ATTEMPTS ?? 5),
  loginLockoutMinutes: Number(process.env.LOGIN_LOCKOUT_MINUTES ?? 15),
  userServiceUrl: process.env.USER_SERVICE_URL ?? "http://localhost:4102",
  internalSecret: process.env.INTERNAL_SERVICE_SECRET ?? "dev-internal-secret",
  nodeEnv: process.env.NODE_ENV ?? "development",
} as const;
