import type { AddressInfo } from "node:net";
import express from "express";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { authRouter } from "./auth.js";

type AuthResponseJson = {
  success: boolean;
  data: { accessToken?: string; refreshToken?: string; user?: unknown } & Record<string, unknown>;
  error: { code: string; message: string } & Record<string, unknown>;
};

const mocks = vi.hoisted(() => ({
  userFindOne: vi.fn(),
  userUpdateOne: vi.fn(),
  userCreate: vi.fn(),
  userFindById: vi.fn(),
  refreshCreate: vi.fn(),
  refreshFindOne: vi.fn(),
  refreshUpdateOne: vi.fn(),
  refreshUpdateMany: vi.fn(),
  passwordResetCreate: vi.fn(),
  passwordResetFindOne: vi.fn(),
  passwordResetUpdateOne: vi.fn(),
  outboxCreate: vi.fn(),
  verifyPassword: vi.fn(),
  hashPassword: vi.fn(),
  signAccessToken: vi.fn(),
  verifyAccessToken: vi.fn(),
  callUserService: vi.fn(),
}));

vi.mock("../models/userCredential.js", () => ({
  UserCredentialModel: {
    findOne: mocks.userFindOne,
    updateOne: mocks.userUpdateOne,
    create: mocks.userCreate,
    findById: mocks.userFindById,
  },
}));

vi.mock("../models/refreshToken.js", () => ({
  RefreshTokenModel: {
    create: mocks.refreshCreate,
    findOne: mocks.refreshFindOne,
    updateOne: mocks.refreshUpdateOne,
    updateMany: mocks.refreshUpdateMany,
  },
  generateRefreshToken: () => ({ token: "refresh-token", jti: "jti-1", familyId: "family-1" }),
  hashToken: () => "hashed-refresh-token",
}));

vi.mock("../models/passwordReset.js", () => ({
  PasswordResetModel: {
    create: mocks.passwordResetCreate,
    findOne: mocks.passwordResetFindOne,
    updateOne: mocks.passwordResetUpdateOne,
  },
}));

vi.mock("../models/outbox.js", () => ({
  OutboxModel: { create: mocks.outboxCreate },
}));

vi.mock("../lib/password.js", () => ({
  hashPassword: mocks.hashPassword,
  verifyPassword: mocks.verifyPassword,
}));

vi.mock("../lib/jwt.js", () => ({
  signAccessToken: mocks.signAccessToken,
  verifyAccessToken: mocks.verifyAccessToken,
}));

vi.mock("../lib/serviceClient.js", () => ({
  callUserService: mocks.callUserService,
}));

function createTestApp(): express.Express {
  const app = express();
  app.use(express.json());
  app.use("/v1/auth", authRouter);
  return app;
}

async function call(
  app: express.Express,
  path: string,
  init: { method?: string; body?: unknown; token?: string } = {},
): Promise<{ status: number; json: AuthResponseJson }> {
  const server = app.listen(0);
  try {
    const { port } = server.address() as AddressInfo;
    const res = await fetch(`http://127.0.0.1:${port}${path}`, {
      method: init.method ?? (init.body ? "POST" : "GET"),
      headers: {
        "content-type": "application/json",
        ...(init.token ? { authorization: `Bearer ${init.token}` } : {}),
      },
      ...(init.body ? { body: JSON.stringify(init.body) } : {}),
    });
    return { status: res.status, json: (await res.json()) as AuthResponseJson };
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

function userDoc(overrides: Record<string, unknown> = {}) {
  return {
    _id: "507f1f77bcf86cd799439011",
    email: "user@example.com",
    passwordHash: "argon2-hash",
    role: "CUSTOMER",
    status: "ACTIVE",
    tokenVersion: 0,
    failedLoginAttempts: 0,
    lockedUntil: null,
    ...overrides,
  };
}

describe("auth routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.verifyPassword.mockResolvedValue(false);
    mocks.hashPassword.mockResolvedValue("argon2-hash");
    mocks.signAccessToken.mockReturnValue("access-token");
    mocks.refreshCreate.mockResolvedValue({});
    mocks.userUpdateOne.mockResolvedValue({});
    mocks.userFindById.mockReturnValue({ select: () => ({ lean: () => Promise.resolve(null) }) });
  });

  it("returns a uniform 401 for unknown users", async () => {
    mocks.userFindOne.mockResolvedValue(null);
    const res = await call(createTestApp(), "/v1/auth/login", {
      body: { email: "missing@example.com", password: "Password123!" },
    });
    expect(res.status).toBe(401);
    expect(res.json.error.code).toBe("UNAUTHORIZED");
    expect(mocks.verifyPassword).not.toHaveBeenCalled();
  });

  it("counts failed logins and locks after the configured threshold", async () => {
    const app = createTestApp();
    mocks.userFindOne.mockResolvedValueOnce(
      userDoc({ failedLoginAttempts: 4 }),
    );

    const first = await call(app, "/v1/auth/login", {
      body: { email: "user@example.com", password: "wrong-password" },
    });
    expect(first.status).toBe(401);
    expect(mocks.userUpdateOne).toHaveBeenCalledWith(
      { _id: "507f1f77bcf86cd799439011" },
      {
        $set: expect.objectContaining({
          failedLoginAttempts: 5,
          lockedUntil: expect.any(Date),
        }),
      },
    );

    mocks.userFindOne.mockResolvedValueOnce(
      userDoc({ failedLoginAttempts: 5, lockedUntil: new Date(Date.now() + 60_000) }),
    );
    const second = await call(app, "/v1/auth/login", {
      body: { email: "user@example.com", password: "wrong-password" },
    });
    expect(second.status).toBe(423);
    expect(second.json.error.code).toBe("ACCOUNT_LOCKED");
    expect(mocks.verifyPassword).toHaveBeenCalledTimes(1);
  });

  it("resets failed-login counters after a successful login", async () => {
    mocks.userFindOne.mockResolvedValue(userDoc({ failedLoginAttempts: 2 }));
    mocks.verifyPassword.mockResolvedValue(true);

    const res = await call(createTestApp(), "/v1/auth/login", {
      body: { email: "user@example.com", password: "Password123!" },
    });

    expect(res.status).toBe(200);
    expect(res.json.data.accessToken).toBe("access-token");
    expect(res.json.data.refreshToken).toBe("refresh-token");
    expect(mocks.userUpdateOne).toHaveBeenCalledWith(
      { _id: "507f1f77bcf86cd799439011" },
      { $set: { failedLoginAttempts: 0, lockedUntil: null } },
    );
    expect(mocks.refreshCreate).toHaveBeenCalled();
  });
});
