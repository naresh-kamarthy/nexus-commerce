import jwt from "jsonwebtoken";
import { env } from "../env.js";
import type { AccessTokenClaims, Role } from "@nexus/shared-types";

const DEFAULT_TTL = env.accessTtl;

export function signAccessToken(claims: {
  userId: string;
  roles: Role[];
  tokenVersion: number;
  sellerIds?: string[];
  warehouseIds?: string[];
  adminPermissions?: string[];
}): string {
  return jwt.sign(
    {
      sub: claims.userId,
      roles: claims.roles,
      tokenVersion: claims.tokenVersion,
      ...(claims.sellerIds ? { sellerIds: claims.sellerIds } : {}),
      ...(claims.warehouseIds ? { warehouseIds: claims.warehouseIds } : {}),
      ...(claims.adminPermissions ? { adminPermissions: claims.adminPermissions } : {}),
    },
    env.jwtAccessSecret,
    {
      algorithm: "HS256",
      issuer: env.jwtIssuer,
      audience: env.jwtAudience,
      expiresIn: DEFAULT_TTL as NonNullable<jwt.SignOptions["expiresIn"]>,
    },
  );
}

export function verifyAccessToken(token: string): AccessTokenClaims {
  const decoded = jwt.verify(token, env.jwtAccessSecret, {
    algorithms: ["HS256"],
    issuer: env.jwtIssuer,
    audience: env.jwtAudience,
  });
  return decoded as AccessTokenClaims;
}
