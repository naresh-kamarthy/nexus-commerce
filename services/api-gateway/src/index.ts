import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { config } from "dotenv";
for (const p of [resolve(process.cwd(), ".env"), resolve(process.cwd(), "../../.env")]) {
  if (existsSync(p)) config({ path: p });
}
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import { httpLogger, createLogger } from "@nexus/logger";
import { ERROR_CODES, isCorsOriginAllowed, parseCorsOrigins } from "@nexus/shared-types";

const SERVICE_NAME = "api-gateway";
const PORT = Number(process.env.PORT ?? 4000);
const JWT_SECRET = process.env.JWT_ACCESS_SECRET ?? "dev-access-secret-change-me-32chars";
const JWT_ISSUER = process.env.JWT_ISSUER ?? "nexus-auth";
const JWT_AUDIENCE = process.env.JWT_AUDIENCE ?? "nexus-platform";
const CORS_ORIGINS = parseCorsOrigins(process.env.CORS_ORIGINS, [
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:5175",
]);
const RATE_LIMIT_PER_MINUTE = Number(process.env.RATE_LIMIT_PER_MINUTE ?? 300);
const AUTH_STRICT_RATE_LIMIT_PER_MINUTE = Number(process.env.AUTH_STRICT_RATE_LIMIT_PER_MINUTE ?? 20);
const AUTH_RATE_LIMIT_PER_MINUTE = Number(process.env.AUTH_RATE_LIMIT_PER_MINUTE ?? 120);
const CHECKOUT_RATE_LIMIT_PER_MINUTE = Number(process.env.CHECKOUT_RATE_LIMIT_PER_MINUTE ?? 30);
const AI_RATE_LIMIT_PER_MINUTE = Number(process.env.AI_RATE_LIMIT_PER_MINUTE ?? 20);
const log = createLogger(SERVICE_NAME);

/** Public endpoints that must not require a bearer token (§10 auth surface). */
const PUBLIC_PATHS = new Set([
  "/v1/auth/register",
  "/v1/auth/login",
  "/v1/auth/refresh",
  "/v1/auth/forgot-password",
  "/v1/auth/reset-password",
  "/v1/auth/logout", // authenticates via refresh cookie/body — no bearer needed
]);

/** Read-only catalog endpoints are public; writes stay JWT-gated. */
const PUBLIC_GET_PREFIXES = ["/v1/products", "/v1/categories"];

export function isPublic(method: string, path: string): boolean {
  if (PUBLIC_PATHS.has(path) || path.startsWith("/health")) return true;
  if (method === "GET" && PUBLIC_GET_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`))) return true;
  return false;
}

/**
 * Route table: URL prefix → downstream service base URL.
 * Phase 3 adds JWT verification + RBAC pre-checks here (§10, §14).
 */
const ROUTES: Array<{ prefix: string; target: string; env: string }> = [
  { prefix: "/v1/auth", target: "", env: "AUTH_SERVICE_URL" },
  { prefix: "/v1/users", target: "", env: "USER_SERVICE_URL" },
  // Specific prefixes must precede their parents (first match wins).
  { prefix: "/v1/sellers/me/products", target: "", env: "PRODUCT_SERVICE_URL" },
  { prefix: "/v1/admin/sellers", target: "", env: "SELLER_SERVICE_URL" },
  { prefix: "/v1/sellers", target: "", env: "SELLER_SERVICE_URL" },
  { prefix: "/v1/products", target: "", env: "PRODUCT_SERVICE_URL" },
  { prefix: "/v1/categories", target: "", env: "PRODUCT_SERVICE_URL" },
  { prefix: "/v1/cart", target: "", env: "CART_SERVICE_URL" },
  { prefix: "/v1/wishlist", target: "", env: "CART_SERVICE_URL" },
  { prefix: "/v1/inventory", target: "", env: "INVENTORY_SERVICE_URL" },
  { prefix: "/v1/warehouses", target: "", env: "INVENTORY_SERVICE_URL" },
  { prefix: "/v1/orders", target: "", env: "ORDER_SERVICE_URL" },
  { prefix: "/v1/checkout", target: "", env: "ORDER_SERVICE_URL" },
  { prefix: "/v1/payments", target: "", env: "PAYMENT_SERVICE_URL" },
  { prefix: "/v1/shipping", target: "", env: "SHIPPING_SERVICE_URL" },
  { prefix: "/v1/notifications", target: "", env: "NOTIFICATION_SERVICE_URL" },
  { prefix: "/v1/search", target: "", env: "SEARCH_SERVICE_URL" },
  { prefix: "/v1/recommendations", target: "", env: "RECOMMENDATION_SERVICE_URL" },
  { prefix: "/v1/analytics", target: "", env: "ANALYTICS_SERVICE_URL" },
  { prefix: "/v1/ops", target: "", env: "ANALYTICS_SERVICE_URL" },
  { prefix: "/v1/ai", target: "", env: "AI_ASSISTANT_SERVICE_URL" },
];

function resolveTarget(envName: string): string | undefined {
  const url = process.env[envName];
  return url && url.length > 0 ? url.replace(/\/$/, "") : undefined;
}

const rateLimitMessage = {
  success: false,
  error: { code: "RATE_LIMITED", message: "Too many requests" },
} as const;

function createLimiter(limit: number) {
  return rateLimit({
    windowMs: 60_000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => req.path.startsWith("/health"),
    message: rateLimitMessage,
  });
}

const globalLimiter = createLimiter(RATE_LIMIT_PER_MINUTE);
const authLimiter = createLimiter(AUTH_RATE_LIMIT_PER_MINUTE);
const authStrictLimiter = createLimiter(AUTH_STRICT_RATE_LIMIT_PER_MINUTE);
const checkoutLimiter = createLimiter(CHECKOUT_RATE_LIMIT_PER_MINUTE);
const aiLimiter = createLimiter(AI_RATE_LIMIT_PER_MINUTE);

const AUTH_STRICT_PATHS = new Set([
  "/v1/auth/register",
  "/v1/auth/login",
  "/v1/auth/forgot-password",
  "/v1/auth/reset-password",
]);

export type RateLimitKind = "global" | "auth" | "auth-strict" | "checkout" | "ai";

export function rateLimitKindFor(path: string): RateLimitKind {
  if (AUTH_STRICT_PATHS.has(path)) return "auth-strict";
  if (path.startsWith("/v1/auth")) return "auth";
  if (path.startsWith("/v1/checkout")) return "checkout";
  if (path.startsWith("/v1/ai")) return "ai";
  return "global";
}

function limiterForKind(kind: RateLimitKind) {
  switch (kind) {
    case "auth-strict":
      return authStrictLimiter;
    case "auth":
      return authLimiter;
    case "checkout":
      return checkoutLimiter;
    case "ai":
      return aiLimiter;
    default:
      return globalLimiter;
  }
}

export function createApp(): express.Express {
  const app = express();
  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => callback(null, isCorsOriginAllowed(origin, CORS_ORIGINS)),
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(httpLogger(SERVICE_NAME));
  app.use((req, res, next) => {
    limiterForKind(rateLimitKindFor(req.path))(req, res, next);
  });

  app.get("/health/live", (_req, res) => res.json({ status: "ok", service: SERVICE_NAME }));
  app.get("/health/ready", (_req, res) => res.json({ status: "ready", service: SERVICE_NAME }));

  // ---- JWT guard: verify bearer token on all non-public /v1 routes ----
  app.use((req, res, next) => {
    if (!req.path.startsWith("/v1/") || isPublic(req.method, req.path)) return next();
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      return res.status(401).json({ success: false, error: { code: ERROR_CODES.UNAUTHORIZED, message: "Missing bearer token" } });
    }
    try {
      jwt.verify(header.slice(7), JWT_SECRET, {
        algorithms: ["HS256"],
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
      });
      next();
    } catch {
      return res.status(401).json({ success: false, error: { code: ERROR_CODES.UNAUTHORIZED, message: "Invalid or expired token" } });
    }
  });

  // ---- Reverse proxy (services re-verify JWT + enforce RBAC) ----
  app.use(async (req, res, next) => {
    const route = ROUTES.find((r) => req.path.startsWith(r.prefix));
    if (!route) return next();

    const base = resolveTarget(route.env);
    if (!base) {
      return res.status(503).json({
        success: false,
        error: { code: "SERVICE_UNAVAILABLE", message: `${route.env} not configured` },
      });
    }

    const correlationId =
      (req.headers["x-correlation-id"] as string | undefined) ?? randomUUID();
    const url = `${base}${req.originalUrl}`;

    try {
      const hasBody = !["GET", "HEAD"].includes(req.method);
      const upstream = await fetch(url, {
        method: req.method,
        headers: {
          "content-type": req.headers["content-type"] ?? "application/json",
          "x-correlation-id": correlationId,
          ...(req.headers.authorization ? { authorization: req.headers.authorization } : {}),
          ...(req.headers.cookie ? { cookie: req.headers.cookie } : {}),
        },
        ...(hasBody ? { body: JSON.stringify(req.body) } : {}),
        signal: AbortSignal.timeout(30_000),
      });

      res.status(upstream.status);
      const ct = upstream.headers.get("content-type");
      if (ct) res.setHeader("content-type", ct);
      for (const cookie of upstream.headers.getSetCookie()) res.append("Set-Cookie", cookie);
      res.setHeader("x-correlation-id", correlationId);
      const text = await upstream.text();
      res.send(text);
    } catch (err) {
      log.error({ err, url }, "upstream request failed");
      res.status(502).json({
        success: false,
        error: { code: "BAD_GATEWAY", message: "Upstream service unavailable" },
      });
    }
  });

  app.use((_req, res) =>
    res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Unknown route" } }),
  );
  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    log.error({ err }, "unhandled gateway error");
    res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: "Internal error" } });
  });
  return app;
}

const isMain =
  process.argv[1] && import.meta.url === new URL("file://" + process.argv[1]).href;
if (isMain) {
  createApp().listen(PORT, () => log.info({ port: PORT }, "api-gateway listening"));
}
