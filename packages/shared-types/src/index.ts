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
