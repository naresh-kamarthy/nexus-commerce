import { describe, expect, it } from "vitest";
import {
  clearFailedLogins,
  effectiveFailedAttempts,
  isLoginLocked,
  registerFailedLogin,
} from "./lockout.js";

const policy = { maxFailedAttempts: 3, lockoutMinutes: 15 };

describe("login lockout", () => {
  it("counts failed attempts and locks at the threshold", () => {
    const now = new Date("2026-01-01T00:00:00Z");
    const first = registerFailedLogin({}, policy, now);
    expect(first).toMatchObject({ failedLoginAttempts: 1, locked: false, lockedUntil: null });

    const second = registerFailedLogin({ failedLoginAttempts: first.failedLoginAttempts }, policy, now);
    expect(second).toMatchObject({ failedLoginAttempts: 2, locked: false });

    const third = registerFailedLogin({ failedLoginAttempts: second.failedLoginAttempts }, policy, now);
    expect(third.failedLoginAttempts).toBe(3);
    expect(third.locked).toBe(true);
    expect(third.lockedUntil?.toISOString()).toBe("2026-01-01T00:15:00.000Z");
  });

  it("detects active and expired lockouts", () => {
    const now = new Date("2026-01-01T00:10:00Z");
    const locked = { lockedUntil: new Date("2026-01-01T00:15:00Z") };
    const expired = { lockedUntil: new Date("2026-01-01T00:05:00Z") };

    expect(isLoginLocked(locked, now)).toBe(true);
    expect(isLoginLocked(expired, now)).toBe(false);
    expect(effectiveFailedAttempts({ failedLoginAttempts: 3, ...expired }, now)).toBe(0);
    expect(effectiveFailedAttempts({ failedLoginAttempts: 3, ...locked }, now)).toBe(3);
  });

  it("clears counters after a successful login", () => {
    expect(clearFailedLogins()).toEqual({ failedLoginAttempts: 0, lockedUntil: null });
  });
});
