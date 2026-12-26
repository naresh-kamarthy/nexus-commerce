import { describe, expect, it } from "vitest";
import { isPublic, rateLimitKindFor } from "./index.js";

describe("gateway public route rules", () => {
  it("allows auth bootstrap endpoints without a bearer token", () => {
    for (const path of [
      "/v1/auth/register",
      "/v1/auth/login",
      "/v1/auth/refresh",
      "/v1/auth/forgot-password",
      "/v1/auth/reset-password",
      "/v1/auth/logout",
    ]) {
      expect(isPublic("POST", path)).toBe(true);
    }
  });

  it("keeps authenticated auth and user routes private", () => {
    expect(isPublic("GET", "/v1/auth/me")).toBe(false);
    expect(isPublic("GET", "/v1/users/me")).toBe(false);
    expect(isPublic("GET", "/v1/internal/users")).toBe(false);
  });

  it("allows public catalog reads but not writes", () => {
    expect(isPublic("GET", "/v1/products")).toBe(true);
    expect(isPublic("GET", "/v1/products/abc")).toBe(true);
    expect(isPublic("GET", "/v1/categories")).toBe(true);
    expect(isPublic("POST", "/v1/products")).toBe(false);
    expect(isPublic("PATCH", "/v1/products/abc")).toBe(false);
  });

  it("always treats health checks as public", () => {
    expect(isPublic("GET", "/health/live")).toBe(true);
    expect(isPublic("GET", "/health/ready")).toBe(true);
  });
});

describe("gateway rate limit buckets", () => {
  it("uses the strictest bucket for credential endpoints", () => {
    expect(rateLimitKindFor("/v1/auth/register")).toBe("auth-strict");
    expect(rateLimitKindFor("/v1/auth/login")).toBe("auth-strict");
    expect(rateLimitKindFor("/v1/auth/forgot-password")).toBe("auth-strict");
    expect(rateLimitKindFor("/v1/auth/reset-password")).toBe("auth-strict");
  });

  it("uses auth, checkout, AI, and global buckets appropriately", () => {
    expect(rateLimitKindFor("/v1/auth/refresh")).toBe("auth");
    expect(rateLimitKindFor("/v1/auth/me")).toBe("auth");
    expect(rateLimitKindFor("/v1/checkout")).toBe("checkout");
    expect(rateLimitKindFor("/v1/checkout/confirm")).toBe("checkout");
    expect(rateLimitKindFor("/v1/ai/chat")).toBe("ai");
    expect(rateLimitKindFor("/v1/products")).toBe("global");
    expect(rateLimitKindFor("/health/live")).toBe("global");
  });
});
