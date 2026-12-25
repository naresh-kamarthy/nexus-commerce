import { z } from "zod";

/**
 * Domain event payload schemas — §8 required event list (docs/architecture/06).
 * Every payload is versioned via envelope.eventVersion; breaking changes bump
 * the version and add an upcaster rather than mutating v1.
 */

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "expected ObjectId");
const uuid = z.string().uuid();
const money = z.object({ amount: z.number().int(), currency: z.string().length(3) });
const orderLine = z.object({
  productId: objectId,
  variantId: objectId.optional(),
  sellerId: objectId,
  warehouseId: objectId.optional(),
  quantity: z.number().int().positive(),
  unitPrice: money,
});

// ---------- Users / sellers ----------
export const UserRegistered = z.object({
  userId: objectId,
  email: z.string().email(),
  role: z.enum(["CUSTOMER", "SELLER", "WAREHOUSE_MANAGER", "ADMIN"]),
});
export const UserProfileUpdated = z.object({
  userId: objectId,
  changedFields: z.array(z.string()),
});
export const SellerRegistered = z.object({
  sellerId: objectId,
  ownerUserId: objectId,
  storeName: z.string(),
});
export const SellerApproved = z.object({
  sellerId: objectId,
  approvedBy: objectId,
  storefrontUrl: z.string().optional(),
});
export const SellerRejected = z.object({
  sellerId: objectId,
  reason: z.string(),
});

// ---------- Catalog ----------
export const ProductCreated = z.object({
  productId: objectId,
  sellerId: objectId,
  name: z.string(),
  categoryId: objectId,
  status: z.string(),
  basePrice: money,
});
export const ProductUpdated = z.object({
  productId: objectId,
  sellerId: objectId,
  changedFields: z.array(z.string()),
  priceChanged: z.boolean(),
});
export const ProductDeleted = z.object({ productId: objectId, sellerId: objectId });
export const ReviewSubmitted = z.object({
  reviewId: objectId,
  productId: objectId,
  orderId: objectId,
  rating: z.number().int().min(1).max(5),
});

// ---------- Inventory ----------
export const InventoryReserved = z.object({
  reservationId: objectId,
  orderId: objectId,
  lines: z.array(
    z.object({
      productId: objectId,
      variantId: objectId.optional(),
      warehouseId: objectId,
      quantity: z.number().int().positive(),
    }),
  ),
  expiresAt: z.string().datetime(),
});
export const InventoryReservationFailed = z.object({
  orderId: objectId,
  reason: z.string(),
  failedLines: z.array(z.object({ productId: objectId, available: z.number().int() })),
});
export const InventoryReleased = z.object({
  reservationId: objectId,
  orderId: objectId,
  reason: z.string(),
});
export const InventoryAdjusted = z.object({
  warehouseId: objectId,
  productId: objectId,
  variantId: objectId.optional(),
  delta: z.number().int(),
  reason: z.string(),
  adjustedBy: objectId,
});
export const StockTransferred = z.object({
  transferId: objectId,
  fromWarehouseId: objectId,
  toWarehouseId: objectId,
  lines: z.array(z.object({ productId: objectId, quantity: z.number().int().positive() })),
  status: z.string(),
});
export const LowStockAlert = z.object({
  warehouseId: objectId,
  productId: objectId,
  variantId: objectId.optional(),
  available: z.number().int(),
  threshold: z.number().int(),
});

// ---------- Orders ----------
export const OrderCreated = z.object({
  orderId: objectId,
  sagaId: uuid,
  customerId: objectId,
  sellerId: objectId,
  lines: z.array(orderLine),
  totals: money,
});
export const OrderConfirmed = z.object({
  orderId: objectId,
  customerId: objectId,
  sellerId: objectId,
  lines: z.array(orderLine),
  totals: money,
  shippingAddress: z.record(z.unknown()),
});
export const OrderStatusChanged = z.object({
  orderId: objectId,
  from: z.string(),
  to: z.string(),
  reason: z.string().optional(),
});
export const OrderCancelled = z.object({
  orderId: objectId,
  customerId: objectId,
  reason: z.string(),
  cancelledBy: z.string(),
});
export const OrderDelivered = z.object({ orderId: objectId, deliveredAt: z.string().datetime() });

// ---------- Payments ----------
export const PaymentInitiated = z.object({
  paymentIntentId: objectId,
  orderId: objectId,
  amount: money,
  provider: z.string(),
});
export const PaymentAuthorized = z.object({
  paymentIntentId: objectId,
  orderId: objectId,
  authorizationCode: z.string().optional(),
});
export const PaymentSucceeded = z.object({
  paymentIntentId: objectId,
  orderId: objectId,
  transactionRef: z.string(),
  amount: money,
});
export const PaymentFailed = z.object({
  paymentIntentId: objectId,
  orderId: objectId,
  errorCode: z.string(),
  errorMessage: z.string(),
});
export const RefundInitiated = z.object({
  refundId: objectId,
  orderId: objectId,
  amount: money,
  reason: z.string(),
});
export const RefundCompleted = z.object({
  refundId: objectId,
  orderId: objectId,
  status: z.enum(["COMPLETED", "FAILED"]),
});

// ---------- Shipping ----------
export const ShipmentCreated = z.object({
  shipmentId: objectId,
  orderId: objectId,
  carrier: z.string(),
  trackingNumber: z.string(),
  estimatedDelivery: z.string().optional(),
});
export const ShipmentDelivered = z.object({
  shipmentId: objectId,
  orderId: objectId,
  deliveredAt: z.string().datetime(),
});

// ---------- Notifications / analytics / AI ----------
export const NotificationSent = z.object({
  notificationId: objectId,
  userId: objectId,
  channel: z.enum(["EMAIL", "SMS", "PUSH", "IN_APP"]),
});
export const AssistantInteraction = z.object({
  sessionId: uuid,
  userId: objectId.optional(),
  intent: z.string(),
  latencyMs: z.number(),
  tokenUsage: z.number().optional(),
});
export const AuditLogged = z.object({
  actorId: objectId,
  actorRole: z.string(),
  action: z.string(),
  resource: z.string(),
  resourceId: z.string().optional(),
  metadata: z.record(z.unknown()).optional(),
});
export const AnalyticsSnapshot = z.object({
  metric: z.string(),
  value: z.number(),
  dimensions: z.record(z.unknown()).optional(),
  bucket: z.string().datetime(),
});
export const SearchIndexUpdated = z.object({ productId: objectId, action: z.enum(["UPSERT", "DELETE"]) });
export const InventoryDiscrepancy = z.object({
  warehouseId: objectId,
  productId: objectId,
  expected: z.number().int(),
  actual: z.number().int(),
});
export const CartCheckedOut = z.object({ cartId: objectId, customerId: objectId, orderIds: z.array(objectId) });

/** eventType → payload schema. Producers validate before publish; consumers validate on receipt. */
export const EVENT_SCHEMAS = {
  "user.registered": UserRegistered,
  "user.profile-updated": UserProfileUpdated,
  "seller.registered": SellerRegistered,
  "seller.approved": SellerApproved,
  "seller.rejected": SellerRejected,
  "product.created": ProductCreated,
  "product.updated": ProductUpdated,
  "product.deleted": ProductDeleted,
  "review.submitted": ReviewSubmitted,
  "inventory.reserved": InventoryReserved,
  "inventory.reservation-failed": InventoryReservationFailed,
  "inventory.released": InventoryReleased,
  "inventory.adjusted": InventoryAdjusted,
  "inventory.transferred": StockTransferred,
  "inventory.low-stock": LowStockAlert,
  "inventory.discrepancy": InventoryDiscrepancy,
  "order.created": OrderCreated,
  "order.confirmed": OrderConfirmed,
  "order.status-changed": OrderStatusChanged,
  "order.cancelled": OrderCancelled,
  "order.delivered": OrderDelivered,
  "payment.initiated": PaymentInitiated,
  "payment.authorized": PaymentAuthorized,
  "payment.succeeded": PaymentSucceeded,
  "payment.failed": PaymentFailed,
  "refund.initiated": RefundInitiated,
  "refund.completed": RefundCompleted,
  "shipment.created": ShipmentCreated,
  "shipment.delivered": ShipmentDelivered,
  "notification.sent": NotificationSent,
  "assistant.interaction": AssistantInteraction,
  "audit.logged": AuditLogged,
  "analytics.snapshot": AnalyticsSnapshot,
  "search.index-updated": SearchIndexUpdated,
  "cart.checked-out": CartCheckedOut,
} as const;

export type EventType = keyof typeof EVENT_SCHEMAS;
export type EventPayload<T extends EventType> = z.infer<(typeof EVENT_SCHEMAS)[T]>;

/** Routing keys on the `nexus.events` topic exchange = eventType. */
export const EVENTS_EXCHANGE = "nexus.events";
export const COMMANDS_EXCHANGE = "nexus.commands";
export const NOTIFICATIONS_EXCHANGE = "nexus.notifications";
export const DLX_EXCHANGE = "nexus.dlx";
