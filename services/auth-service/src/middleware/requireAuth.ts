import type { Request, Response, NextFunction } from "express";
import { verifyAccessToken } from "../lib/jwt.js";
import { UserCredentialModel } from "../models/userCredential.js";
import { ERROR_CODES, hasAnyRole, hasPermission, type AccessTokenClaims } from "@nexus/shared-types";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: AccessTokenClaims;
    }
  }
}

/** Bearer JWT verification + tokenVersion revocation check. */
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ success: false, error: { code: ERROR_CODES.UNAUTHORIZED, message: "Missing bearer token" } });
  }
  try {
    const claims = verifyAccessToken(header.slice(7));
    // tokenVersion revocation check (password change / logout-all)
    const user = await UserCredentialModel.findById(claims.sub).select("tokenVersion status").lean();
    if (!user || user.status !== "ACTIVE" || user.tokenVersion !== claims.tokenVersion) {
      return res.status(401).json({ success: false, error: { code: ERROR_CODES.UNAUTHORIZED, message: "Token revoked" } });
    }
    req.auth = claims;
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
