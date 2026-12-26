/**
 * @nexus/shared-types — DTOs, enums, and common API shapes shared across
 * apps and services. Single source of truth for cross-boundary types.
 */

// ---------- Roles & permissions (§10 RBAC) ----------
export const ROLES = ["CUSTOMER", "SELLER", "ADMIN", "WAREHOUSE_MANAGER"] as const;
export type Role = (typeof ROLES)[number];

/** Elevated Admin permission flags — Super Admin is ADMIN + flags, not a 5th role. */
export const ADMIN_PERMISSIONS = [
  "platform.config",
  "commissions.override",
  "roles.grant",
  "events.replay.any",
  "sellers.force_approve",
] as const;
export type AdminPermission = (typeof ADMIN_PERMISSIONS)[number];

// ---------- JWT claims ----------
export interface AccessTokenClaims {
  sub: string; // userId
  roles: Role[];
  sellerIds?: string[];
  warehouseIds?: string[];
  adminPermissions?: AdminPermission[];
  tokenVersion: number;
  iss: string;
  aud: string;
  iat: number;
  exp: number;
}

// ---------- RBAC permission matrix & ownership helpers (§10.2) ----------
export const PERMISSIONS = [
  "catalog.read",
  "wishlist.write.own",
  "cart.write.own",
  "orders.read.own",
  "orders.cancel.own",
  "orders.read.store",
  "orders.read.warehouse",
  "payments.read.own",
  "shipments.read.own",
  "notifications.read.own",
  "users.profile.read.own",
  "users.profile.write.own",
  "users.addresses.write.own",
  "products.write",
  "products.moderate",
  "sellers.read.own",
  "sellers.write.own",
  "sellers.approve",
  "inventory.read",
  "inventory.adjust",
  "warehouses.manage.assigned",
  "commissions.read.own",
  "commissions.config",
  "analytics.read",
  "ops.dlq.retry",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const ALL_PERMISSIONS: readonly Permission[] = PERMISSIONS;

export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  CUSTOMER: [
    "catalog.read",
    "wishlist.write.own",
    "cart.write.own",
    "orders.read.own",
    "orders.cancel.own",
    "payments.read.own",
    "shipments.read.own",
    "notifications.read.own",
    "users.profile.read.own",
    "users.profile.write.own",
    "users.addresses.write.own",
  ],
  SELLER: [
    "catalog.read",
    "sellers.read.own",
    "sellers.write.own",
    "products.write",
    "orders.read.store",
    "commissions.read.own",
    "notifications.read.own",
    "users.profile.read.own",
    "users.profile.write.own",
    "users.addresses.write.own",
  ],
  WAREHOUSE_MANAGER: [
    "catalog.read",
    "inventory.read",
    "inventory.adjust",
    "warehouses.manage.assigned",
    "orders.read.warehouse",
    "notifications.read.own",
    "users.profile.read.own",
    "users.profile.write.own",
    "users.addresses.write.own",
  ],
  ADMIN: ALL_PERMISSIONS,
};

type RoleBearer = { roles?: readonly string[] } | undefined;
type PermissionBearer = { roles?: readonly string[]; adminPermissions?: readonly string[] } | undefined;
type ScopedBearer = {
  roles?: readonly string[];
  sellerIds?: readonly string[];
  warehouseIds?: readonly string[];
} | undefined;

export function hasAnyRole(claims: RoleBearer, roles: readonly string[]): boolean {
  const userRoles = claims?.roles ?? [];
  return roles.some((role) => userRoles.includes(role));
}

export function hasPermission(claims: PermissionBearer, permission: string): boolean {
  if (!claims) return false;
  if (claims.adminPermissions?.includes(permission as AdminPermission)) return true;
  return (claims.roles ?? []).some((role) =>
    (ROLE_PERMISSIONS[role as Role] ?? []).includes(permission as Permission),
  );
}

export function hasAdminPermission(claims: PermissionBearer, permission: AdminPermission): boolean {
  return claims?.adminPermissions?.includes(permission) ?? false;
}

export function isOwner(claims: { sub?: string } | undefined, ownerId: string): boolean {
  return claims?.sub === ownerId;
}

export function hasScopedId(
  claims: ScopedBearer,
  scope: "sellerIds" | "warehouseIds",
  id: string,
): boolean {
  return claims?.[scope]?.includes(id) ?? false;
}

export function canAccessSeller(claims: ScopedBearer, sellerId: string): boolean {
  return hasAnyRole(claims, ["ADMIN"]) || hasScopedId(claims, "sellerIds", sellerId);
}

export function canAccessWarehouse(claims: ScopedBearer, warehouseId: string): boolean {
  return (
    hasAnyRole(claims, ["ADMIN"]) ||
    (hasAnyRole(claims, ["WAREHOUSE_MANAGER"]) && hasScopedId(claims, "warehouseIds", warehouseId))
  );
}

// ---------- CORS helpers (§10.3) ----------
export function parseCorsOrigins(raw: string | undefined, defaults: readonly string[] = []): string[] {
  const value = raw?.trim();
  if (!value) return [...defaults];
  return value
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export function isCorsOriginAllowed(origin: string | undefined, allowedOrigins: readonly string[]): boolean {
  if (!origin) return true; // server-to-server / non-browser clients send no Origin
  return allowedOrigins.includes("*") || allowedOrigins.includes(origin);
}

// ---------- API envelope ----------
export interface ApiSuccess<T> {
  success: true;
  data: T;
  meta?: PaginationMeta;
}
export interface ApiError {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}
export type ApiResponse<T> = ApiSuccess<T> | ApiError;

export interface PaginationQuery {
  page?: number;
  limit?: number;
  sort?: string;
}
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// ---------- Domain enums ----------
export const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "REFUNDED",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const SAGA_STATUSES = [
  "IN_PROGRESS",
  "COMPENSATING",
  "CONFIRMED",
  "FAILED",
  "COMPLETED",
] as const;
export type SagaStatus = (typeof SAGA_STATUSES)[number];

export const PAYMENT_STATUSES = [
  "INITIATED",
  "AUTHORIZED",
  "CAPTURED",
  "FAILED",
  "VOIDED",
  "REFUNDED",
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const RESERVATION_STATUSES = ["ACTIVE", "CONSUMED", "RELEASED", "EXPIRED"] as const;
export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

export const SELLER_STATUSES = ["PENDING", "APPROVED", "REJECTED", "SUSPENDED"] as const;
export type SellerStatus = (typeof SELLER_STATUSES)[number];

export const PRODUCT_STATUSES = ["DRAFT", "PENDING_REVIEW", "ACTIVE", "SUSPENDED", "ARCHIVED"] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

// ---------- Common DTOs ----------
export interface Money {
  amount: number; // minor units (paise/cents)
  currency: string; // ISO 4217, e.g. "INR", "USD"
}

export interface Address {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone?: string;
}

export interface Page<T> {
  items: T[];
  meta: PaginationMeta;
}

// ---------- Error codes ----------
export const ERROR_CODES = {
  VALIDATION: "VALIDATION_ERROR",
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  ACCOUNT_LOCKED: "ACCOUNT_LOCKED",
  NOT_FOUND: "NOT_FOUND",
  CONFLICT: "CONFLICT",
  IDEMPOTENCY_REPLAY: "IDEMPOTENCY_REPLAY",
  RATE_LIMITED: "RATE_LIMITED",
  INTERNAL: "INTERNAL_ERROR",
  INSUFFICIENT_STOCK: "INSUFFICIENT_STOCK",
  PAYMENT_FAILED: "PAYMENT_FAILED",
  SAGA_COMPENSATED: "SAGA_COMPENSATED",
} as const;
export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];
