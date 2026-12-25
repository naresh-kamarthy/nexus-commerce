#!/usr/bin/env node
/**
 * db-setup.mjs — orchestrates per-service DB migrations/seed index creation.
 * Phase 2: verifies connectivity and reports per-service DB names.
 * Later phases register migrations under each service's src/db/migrations dir.
 */
import { MongoClient } from "mongodb";

const URI = process.env.MONGO_URI ?? "mongodb://localhost:27017/nexus?replicaSet=rs0";

// service → database name (docs/architecture/05)
const SERVICE_DBS = {
  "auth-service": "auth_db",
  "user-service": "user_db",
  "seller-service": "seller_db",
  "product-service": "product_db",
  "cart-service": "cart_db",
  "inventory-service": "inventory_db",
  "order-service": "order_db",
  "payment-service": "payment_db",
  "shipping-service": "shipping_db",
  "notification-service": "notification_db",
  "search-service": "search_db",
  "recommendation-service": "reco_db",
  "analytics-service": "analytics_db",
  "ai-assistant-service": "ai_db",
};

const client = new MongoClient(URI);
try {
  await client.connect();
  const admin = client.db().admin();
  await admin.command({ ping: 1 });
  console.log("MongoDB connected:", URI.replace(/\/\/.*@/, "//***@"));

  for (const [svc, dbName] of Object.entries(SERVICE_DBS)) {
    await client.db(dbName).createCollection("_migrations").catch(() => {});
    console.log(`  ${svc.padEnd(24)} → ${dbName}`);
  }
  console.log("\nDB scaffolding complete. Per-service migrations land in their own phases.");
} catch (err) {
  console.error("db-setup failed:", err.message);
  process.exitCode = 1;
} finally {
  await client.close();
}
