import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../env.js";
import { ERROR_CODES, hasAnyRole, hasPermission, type AccessTokenClaims } from "@nexus/shared-types";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: AccessTokenClaims;
    }
  }
}

/** Verify Bearer JWT signature/expiry. Revocation (tokenVersion) is enforced
 *  by auth-service; services re-verify via /v1/auth/internal/verify when needed. */
export function verifyToken(token: string): AccessTokenClaims {
  return jwt.verify(token, env.jwtAccessSecret, {
    algorithms: ["HS256"],
    issuer: env.jwtIssuer,
    audience: env.jwtAudience,
  }) as AccessTokenClaims;
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ success: false, error: { code: ERROR_CODES.UNAUTHORIZED, message: "Missing bearer token" } });
  }
  try {
    req.auth = verifyToken(header.slice(7));
    next();
  } catch {
    return res.status(401).json({ success: false, error: { code: ERROR_CODES.UNAUTHORIZED, message: "Invalid or expired token" } });
  }
}

export function requireRole(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!hasAnyRole(req.auth, roles)) {
      return res.status(403).json({ success: false, error: { code: ERROR_CODES.FORBIDDEN, message: "Insufficient role" } });
    }
    next();
  };
}

export function requirePermission(...permissions: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!permissions.some((permission) => hasPermission(req.auth, permission))) {
      return res.status(403).json({ success: false, error: { code: ERROR_CODES.FORBIDDEN, message: "Insufficient permission" } });
    }
    next();
  };
}

/** Internal service-to-service guard (shared secret until Phase 8 service JWTs). */
export function requireInternal(req: Request, res: Response, next: NextFunction) {
  if (req.headers["x-internal-secret"] !== env.internalSecret) {
    return res.status(401).json({ success: false, error: { code: ERROR_CODES.UNAUTHORIZED, message: "Invalid internal credentials" } });
  }
  next();
}
