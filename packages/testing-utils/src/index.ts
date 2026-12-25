import { MongoClient, type Db } from "mongodb";

/**
 * Shared test/dev helpers (§19 packages/testing-utils).
 * Testcontainers wrappers land here as integration suites need them.
 */

export const TEST_MONGO_URI =
  process.env.TEST_MONGO_URI ?? "mongodb://localhost:27017/nexus_test?replicaSet=rs0";

let client: MongoClient | undefined;

/** Connect (or reuse) a Mongo client for tests/seed scripts. */
export async function connectMongo(uri = TEST_MONGO_URI): Promise<{ client: MongoClient; db: (name: string) => Db }> {
  client ??= new MongoClient(uri);
  await client.connect();
  return { client, db: (name: string) => client!.db(name) };
}

export async function closeMongo(): Promise<void> {
  await client?.close();
  client = undefined;
}

// ---------- Factories (extend per domain as services land) ----------
/** Generate a 24-char hex string shaped like a Mongo ObjectId (for test fixtures). */
export function objectIdLike(): string {
  return crypto.randomUUID().replace(/-/g, "").slice(0, 24);
}

export const TEST_USERS = {
  admin: { email: "admin@nexus.local", password: "AdminPass123!", role: "ADMIN" },
  seller: { email: "seller@nexus.local", password: "SellerPass123!", role: "SELLER" },
  customer: { email: "customer@nexus.local", password: "CustomerPass123!", role: "CUSTOMER" },
  warehouse: { email: "warehouse@nexus.local", password: "WarehousePass123!", role: "WAREHOUSE_MANAGER" },
} as const;
