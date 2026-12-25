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
import { ERROR_CODES } from "@nexus/shared-types";

const SERVICE_NAME = "api-gateway";
const PORT = Number(process.env.PORT ?? 4000);
const JWT_SECRET = process.env.JWT_ACCESS_SECRET ?? "dev-access-secret-change-me-32chars";
const JWT_ISSUER = process.env.JWT_ISSUER ?? "nexus-auth";
const JWT_AUDIENCE = process.env.JWT_AUDIENCE ?? "nexus-platform";
const log = createLogger(SERVICE_NAME);

/** Public endpoints that must not require a bearer token (§10 auth surface). */
const PUBLIC_PATHS = new Set([
  "/v1/auth/register",
  "/v1/auth/login",
  "/v1/auth/refresh",
  "/v1/auth/forgot-password",
  "/v1/auth/reset-password",
]);

function isPublic(path: string): boolean {
  return PUBLIC_PATHS.has(path) || path.startsWith("/health");
}

/**
 * Route table: URL prefix → downstream service base URL.
 * Phase 3 adds JWT verification + RBAC pre-checks here (§10, §14).
 */
const ROUTES: Array<{ prefix: string; target: string; env: string }> = [
  { prefix: "/v1/auth", target: "", env: "AUTH_SERVICE_URL" },
  { prefix: "/v1/users", target: "", env: "USER_SERVICE_URL" },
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

export function createApp(): express.Express {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: true, credentials: true }));
  app.use(express.json({ limit: "1mb" }));
  app.use(httpLogger(SERVICE_NAME));
  app.use(
    rateLimit({
      windowMs: 60_000,
      limit: 300,
      standardHeaders: true,
      legacyHeaders: false,
      message: { success: false, error: { code: "RATE_LIMITED", message: "Too many requests" } },
    }),
  );

  app.get("/health/live", (_req, res) => res.json({ status: "ok", service: SERVICE_NAME }));
  app.get("/health/ready", (_req, res) => res.json({ status: "ready", service: SERVICE_NAME }));

  // ---- JWT guard: verify bearer token on all non-public /v1 routes ----
  app.use((req, res, next) => {
    if (!req.path.startsWith("/v1/") || isPublic(req.path)) return next();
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
        },
        ...(hasBody ? { body: JSON.stringify(req.body) } : {}),
        signal: AbortSignal.timeout(30_000),
      });

      res.status(upstream.status);
      const ct = upstream.headers.get("content-type");
      if (ct) res.setHeader("content-type", ct);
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
