import { Router, type Router as RouterType } from "express";
import { z } from "zod";
import { randomBytes, createHash, randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { envelope, EVENTS_EXCHANGE, type EventPayload } from "@nexus/event-contracts";
import { ERROR_CODES, type Role } from "@nexus/shared-types";
import { email, password } from "@nexus/validation";
import { UserCredentialModel } from "../models/userCredential.js";
import { RefreshTokenModel, generateRefreshToken, hashToken } from "../models/refreshToken.js";
import { OutboxModel } from "../models/outbox.js";
import { PasswordResetModel } from "../models/passwordReset.js";
import { hashPassword, verifyPassword } from "../lib/password.js";
import { clearFailedLogins, isLoginLocked, registerFailedLogin } from "../lib/lockout.js";
import { signAccessToken, verifyAccessToken } from "../lib/jwt.js";
import { callUserService } from "../lib/serviceClient.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { env } from "../env.js";

export const authRouter: RouterType = Router();

const registerSchema = z.object({
  email,
  password,
  // Privileged roles (ADMIN, WAREHOUSE_MANAGER) are provisioned internally only.
  role: z.enum(["CUSTOMER", "SELLER"]).default("CUSTOMER"),
  displayName: z.string().min(1).max(120).optional(),
});
const loginSchema = z.object({ email, password });
const refreshSchema = z.object({ refreshToken: z.string().min(20).optional() });
const forgotSchema = z.object({ email });
const resetSchema = z.object({ token: z.string().min(20), password });

function apiError(res: import("express").Response, status: number, code: string, message: string) {
  return res.status(status).json({ success: false, error: { code, message } });
}

// ---------- Refresh token transport: httpOnly cookie (XSS-safe) ----------
// The cookie is scoped to /v1/auth/* so it is only ever sent to auth endpoints.
// The raw refresh token is never exposed to client-side JavaScript.
const REFRESH_COOKIE = "nexus_rt";

function refreshCookieAttributes(): string {
  const secure = env.nodeEnv === "production" ? "; Secure" : "";
  return `HttpOnly; Path=/v1/auth; SameSite=Lax; Max-Age=${env.refreshTtlDays * 86_400}${secure}`;
}

function setRefreshCookie(res: import("express").Response, token: string) {
  res.append("Set-Cookie", `${REFRESH_COOKIE}=${token}; ${refreshCookieAttributes()}`);
}

function clearRefreshCookie(res: import("express").Response) {
  res.append("Set-Cookie", `${REFRESH_COOKIE}=; Path=/v1/auth; HttpOnly; SameSite=Lax; Max-Age=0`);
}

function readCookie(req: import("express").Request, name: string): string | undefined {
  const header = req.headers.cookie;
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === name) return decodeURIComponent(rest.join("="));
  }
  return undefined;
}

interface TokenMeta {
  userAgent?: string | undefined;
  ip?: string | undefined;
}

async function issueTokenPair(
  user: { _id: mongoose.Types.ObjectId; role: Role; tokenVersion: number },
  meta: TokenMeta,
) {
  const accessToken = signAccessToken({
    userId: user._id.toString(),
    roles: [user.role],
    tokenVersion: user.tokenVersion,
  });
  const { token, jti, familyId } = generateRefreshToken();
  await RefreshTokenModel.create({
    jti,
    userId: user._id,
    familyId,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + env.refreshTtlDays * 86_400_000),
    userAgent: meta.userAgent,
    ip: meta.ip,
  });
  return { accessToken, refreshToken: token };
}

// ---------- POST /v1/auth/register ----------
authRouter.post("/register", async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return apiError(res, 400, ERROR_CODES.VALIDATION, parsed.error.issues[0]?.message ?? "Invalid input");
  }
  const { email: mail, password: pwd, role, displayName } = parsed.data;

  const existing = await UserCredentialModel.findOne({ email: mail }).lean();
  if (existing) return apiError(res, 409, ERROR_CODES.CONFLICT, "Email already registered");

  const passwordHash = await hashPassword(pwd);
  const session = await mongoose.startSession();
  let user: InstanceType<typeof UserCredentialModel> | undefined;
  try {
    session.startTransaction();
    [user] = await UserCredentialModel.create(
      [{ email: mail, passwordHash, role, status: "ACTIVE", tokenVersion: 0 }],
      { session },
    );
    // Transactional outbox (§08): domain write + event intent commit atomically.
    // Relay worker publishes PENDING rows — ships in Phase 9.
    const payload: EventPayload<"user.registered"> = { userId: user!._id.toString(), email: mail, role };
    await OutboxModel.create(
      [
        {
          eventId: randomUUID(),
          exchange: EVENTS_EXCHANGE,
          routingKey: "user.registered",
          payload: envelope("user.registered", 1, "auth-service", { type: "User", id: user!._id.toString() }, payload, {
            correlationId: (req.headers["x-correlation-id"] as string) ?? randomUUID(),
          }),
          status: "PENDING",
        },
      ],
      { session },
    );
    await session.commitTransaction();
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }

  // Provision profile in user-service (sync internal call — hardened in Phase 8)
  const profileRes = await callUserService("/v1/internal/users", {
    userId: user!._id.toString(),
    email: mail,
    displayName,
    role,
  });
  if (!profileRes.ok) {
    await UserCredentialModel.updateOne({ _id: user!._id }, { status: "SUSPENDED" });
    return apiError(res, 502, ERROR_CODES.INTERNAL, "Profile provisioning failed");
  }

  const pair = await issueTokenPair(user!, { userAgent: req.headers["user-agent"], ip: req.ip });
  setRefreshCookie(res, pair.refreshToken);
  return res.status(201).json({
    success: true,
    data: {
      user: { id: user!._id.toString(), email: mail, role },
      accessToken: pair.accessToken,
      refreshToken: pair.refreshToken,
    },
  });
});

// ---------- POST /v1/auth/login ----------
authRouter.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return apiError(res, 400, ERROR_CODES.VALIDATION, "Invalid credentials format");
  const { email: mail, password: pwd } = parsed.data;

  const user = await UserCredentialModel.findOne({ email: mail });
  // Uniform error — don't reveal whether the email exists
  if (!user || user.status !== "ACTIVE") {
    return apiError(res, 401, ERROR_CODES.UNAUTHORIZED, "Invalid email or password");
  }
  if (isLoginLocked(user)) {
    return apiError(res, 423, ERROR_CODES.ACCOUNT_LOCKED, "Account temporarily locked. Try again later.");
  }
  if (!(await verifyPassword(user.passwordHash, pwd))) {
    const failure = registerFailedLogin(user, {
      maxFailedAttempts: env.loginMaxFailedAttempts,
      lockoutMinutes: env.loginLockoutMinutes,
    });
    await UserCredentialModel.updateOne(
      { _id: user._id },
      { $set: { failedLoginAttempts: failure.failedLoginAttempts, lockedUntil: failure.lockedUntil } },
    );
    return apiError(res, 401, ERROR_CODES.UNAUTHORIZED, "Invalid email or password");
  }

  await UserCredentialModel.updateOne({ _id: user._id }, { $set: clearFailedLogins() });
  const pair = await issueTokenPair(user, { userAgent: req.headers["user-agent"], ip: req.ip });
  setRefreshCookie(res, pair.refreshToken);
  return res.json({
    success: true,
    data: {
      user: { id: user._id.toString(), email: user.email, role: user.role },
      accessToken: pair.accessToken,
      refreshToken: pair.refreshToken,
    },
  });
});

// ---------- POST /v1/auth/refresh ----------
authRouter.post("/refresh", async (req, res) => {
  const parsed = refreshSchema.safeParse(req.body ?? {});
  // Token may arrive in the body (non-browser clients) or the httpOnly cookie (SPAs).
  const refreshToken = parsed.success ? (parsed.data.refreshToken ?? readCookie(req, REFRESH_COOKIE)) : readCookie(req, REFRESH_COOKIE);
  if (!refreshToken) return apiError(res, 400, ERROR_CODES.VALIDATION, "refreshToken required");

  const tokenHash = hashToken(refreshToken);
  const stored = await RefreshTokenModel.findOne({ tokenHash });
  if (!stored || stored.expiresAt < new Date()) {
    return apiError(res, 401, ERROR_CODES.UNAUTHORIZED, "Invalid or expired refresh token");
  }

  // Reuse detection: presenting an already-rotated token means compromise →
  // revoke the entire token family (§10 refresh-token rotation).
  if (stored.revokedAt) {
    await RefreshTokenModel.updateMany(
      { familyId: stored.familyId, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
    return apiError(res, 401, ERROR_CODES.UNAUTHORIZED, "Refresh token reuse detected — session revoked");
  }

  const user = await UserCredentialModel.findById(stored.userId);
  if (!user || user.status !== "ACTIVE") {
    return apiError(res, 401, ERROR_CODES.UNAUTHORIZED, "Account unavailable");
  }

  // Rotate: issue new token in same family, revoke the old one
  const { token, jti } = generateRefreshToken();
  await RefreshTokenModel.create({
    jti,
    userId: user._id,
    familyId: stored.familyId,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + env.refreshTtlDays * 86_400_000),
    userAgent: req.headers["user-agent"],
    ip: req.ip,
  });
  await RefreshTokenModel.updateOne({ _id: stored._id }, { revokedAt: new Date(), replacedByJti: jti });

  const accessToken = signAccessToken({
    userId: user._id.toString(),
    roles: [user.role],
    tokenVersion: user.tokenVersion,
  });
  setRefreshCookie(res, token);
  return res.json({ success: true, data: { accessToken, refreshToken: token } });
});

// ---------- POST /v1/auth/logout ----------
authRouter.post("/logout", async (req, res) => {
  const parsed = refreshSchema.safeParse(req.body ?? {});
  const refreshToken = parsed.success ? (parsed.data.refreshToken ?? readCookie(req, REFRESH_COOKIE)) : readCookie(req, REFRESH_COOKIE);
  if (refreshToken) {
    await RefreshTokenModel.updateOne(
      { tokenHash: hashToken(refreshToken), revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
  }
  clearRefreshCookie(res);
  return res.json({ success: true, data: { revoked: true } });
});

// ---------- GET /v1/auth/me ----------
authRouter.get("/me", requireAuth, async (req, res) => {
  const user = await UserCredentialModel.findById(req.auth!.sub).lean();
  if (!user) return apiError(res, 404, ERROR_CODES.NOT_FOUND, "User not found");
  return res.json({
    success: true,
    data: { id: user._id.toString(), email: user.email, role: user.role, status: user.status },
  });
});

// ---------- POST /v1/auth/forgot-password ----------
authRouter.post("/forgot-password", async (req, res) => {
  const parsed = forgotSchema.safeParse(req.body);
  if (!parsed.success) return apiError(res, 400, ERROR_CODES.VALIDATION, "email required");
  // Always 200 — never reveal account existence
  const user = await UserCredentialModel.findOne({ email: parsed.data.email });
  let devResetToken: string | undefined;
  if (user) {
    const token = randomBytes(32).toString("base64url");
    await PasswordResetModel.create({
      userId: user._id,
      tokenHash: createHash("sha256").update(token).digest("hex"),
      expiresAt: new Date(Date.now() + 60 * 60_000),
    });
    // Delivery via notification-service lands in Phase 7. In local dev we return
    // the raw token so the reset flow is testable before email exists.
    if (env.nodeEnv !== "production") devResetToken = token;
  }
  return res.json({
    success: true,
    data: {
      message: "If the account exists, a reset link was sent.",
      ...(devResetToken ? { devResetToken } : {}),
    },
  });
});

// ---------- POST /v1/auth/reset-password ----------
authRouter.post("/reset-password", async (req, res) => {
  const parsed = resetSchema.safeParse(req.body);
  if (!parsed.success) return apiError(res, 400, ERROR_CODES.VALIDATION, "token and password required");
  const tokenHash = createHash("sha256").update(parsed.data.token).digest("hex");
  const reset = await PasswordResetModel.findOne({
    tokenHash,
    usedAt: null,
    expiresAt: { $gt: new Date() },
  });
  if (!reset) return apiError(res, 400, ERROR_CODES.VALIDATION, "Invalid or expired reset token");

  const passwordHash = await hashPassword(parsed.data.password);
  await UserCredentialModel.updateOne(
    { _id: reset.userId },
    { passwordHash, $inc: { tokenVersion: 1 } }, // invalidates all access tokens
  );
  await PasswordResetModel.updateOne({ _id: reset._id }, { usedAt: new Date() });
  await RefreshTokenModel.updateMany(
    { userId: reset.userId, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
  return res.json({ success: true, data: { message: "Password updated. Please log in again." } });
});

// ---------- POST /v1/auth/internal/verify (service-to-service) ----------
authRouter.post("/internal/verify", async (req, res) => {
  if (req.headers["x-internal-secret"] !== env.internalSecret) {
    return apiError(res, 401, ERROR_CODES.UNAUTHORIZED, "Invalid internal credentials");
  }
  const parsed = z.object({ token: z.string().min(10) }).safeParse(req.body);
  if (!parsed.success) return apiError(res, 400, ERROR_CODES.VALIDATION, "token required");
  try {
    const claims = verifyAccessToken(parsed.data.token);
    return res.json({ success: true, data: claims });
  } catch {
    return apiError(res, 401, ERROR_CODES.UNAUTHORIZED, "Invalid token");
  }
});
