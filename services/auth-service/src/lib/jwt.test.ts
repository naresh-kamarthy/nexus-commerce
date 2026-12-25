import { describe, it, expect } from "vitest";
import jwt from "jsonwebtoken";
import { signAccessToken, verifyAccessToken } from "./jwt.js";
import { env } from "../env.js";

describe("JWT access tokens", () => {
  it("signs and verifies a token with expected claims", () => {
    const token = signAccessToken({ userId: "507f1f77bcf86cd799439011", roles: ["CUSTOMER"], tokenVersion: 0 });
    const claims = verifyAccessToken(token);
    expect(claims.sub).toBe("507f1f77bcf86cd799439011");
    expect(claims.roles).toEqual(["CUSTOMER"]);
    expect(claims.iss).toBe(env.jwtIssuer);
    expect(claims.aud).toBe(env.jwtAudience);
    expect(claims.exp).toBeGreaterThan(claims.iat);
  });

  it("rejects a tampered token", () => {
    const token = signAccessToken({ userId: "507f1f77bcf86cd799439011", roles: ["CUSTOMER"], tokenVersion: 0 });
    const [h, p, s] = token.split(".");
    expect(() => verifyAccessToken(`${h}.${p}x.${s}`)).toThrow();
  });

  it("rejects tokens signed with a different secret", () => {
    const forged = jwt.sign({ sub: "x" }, "wrong-secret", { algorithm: "HS256", issuer: env.jwtIssuer, audience: env.jwtAudience });
    expect(() => verifyAccessToken(forged)).toThrow();
  });
});
