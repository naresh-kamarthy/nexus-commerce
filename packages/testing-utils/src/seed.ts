/**
 * Seed entry — orchestrates per-service seeds once they exist (Phase 3+).
 * For now: verifies infra connectivity and prints next steps.
 */
import { connectMongo, closeMongo, TEST_USERS } from "./index.js";

async function main() {
  try {
    const { db } = await connectMongo();
    await db("nexus_admin").command({ ping: 1 });
    console.log("MongoDB reachable.");
    console.log("Demo accounts (created by auth-service seed in Phase 3):");
    for (const [k, v] of Object.entries(TEST_USERS)) {
      console.log(`  ${k.padEnd(10)} ${v.email} / ${v.password}`);
    }
  } catch (err) {
    console.error("Seed preflight failed:", err);
    process.exitCode = 1;
  } finally {
    await closeMongo();
  }
}

main();
