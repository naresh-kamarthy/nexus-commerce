import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword } from "./password.js";

describe("password hashing (argon2id)", () => {
  it("hashes and verifies a password", async () => {
    const hash = await hashPassword("Sup3rSecret!Pass");
    expect(hash).toMatch(/^\$argon2id\$/);
    expect(await verifyPassword(hash, "Sup3rSecret!Pass")).toBe(true);
    expect(await verifyPassword(hash, "wrong-password")).toBe(false);
  });

  it("produces different hashes for same password (salted)", async () => {
    const a = await hashPassword("SamePass123!");
    const b = await hashPassword("SamePass123!");
    expect(a).not.toBe(b);
  });
});
