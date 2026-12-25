# 02 — User Journeys

Journey maps for the four primary roles. Each journey lists actors, steps, systems touched,
and failure/edge cases the design must handle.

---

## 2.1 Customer Journeys

### CJ-1 Registration & Authentication
1. Register (email + password) → `auth-service` issues verification → `user-service` creates profile.
2. Login → access token (15 min) + refresh token (rotating, revocable, stored hashed in Redis/Mongo).
3. Edge: duplicate email, weak password (Zod policy), locked account after N failures, refresh reuse detection → revoke family.

### CJ-2 Product Discovery
1. Browse categories → `product-service` catalog API (cached in Redis).
2. Keyword search → `search-service` (Mongo Atlas Search / indexed text in MVP).
3. Filter/sort (price, category, rating, availability) → server-side pagination.
4. Product detail → variants, media, seller info, stock availability (per warehouse aggregate).
5. Compare products → client-side comparison tray (no backend state).

### CJ-3 Shopping
1. Add to cart → `cart-service` (guest cart mergeable on login).
2. Wishlist → `cart-service` wishlist collection.
3. Checkout → see CJ-5.

### CJ-4 Reviews & Ratings
- Verified-purchase reviews only; moderation queue for admin. (Advanced phase; MVP may stub.)

### CJ-5 Checkout (the flagship flow — see `07-distributed-checkout-saga.md`)
1. Cart → checkout summary (multi-seller grouping visible).
2. Select shipping address + method per seller group.
3. Apply coupon if present (advanced).
4. `order-service` creates order(s) — one per seller — via Saga:
   - Reserve inventory per warehouse (`inventory-service`)
   - Authorize payment (`payment-service`, mock provider MVP)
   - Confirm order, publish `OrderConfirmed`
5. Compensation on any failure: release reservations, void auth.
6. Order tracking page via Socket.IO order events + polling fallback.

### CJ-6 Post-Purchase
- Order history, invoice download, cancel (before shipment), return request (advanced),
  refund status via `RefundCompleted` event → notification.

### CJ-7 AI Assistant (Advanced)
- Conversational discovery, product Q&A via RAG over catalog, order-status lookup
  (authorized, scoped to the user), comparison summaries.

---

## 2.2 Seller Journeys

### SJ-1 Onboarding
1. Apply → `seller-service` creates pending seller → `SellerRegistered` event.
2. Admin verifies KYC/docs → `SellerApproved` event → storefront activated.
3. Edge: rejection with reason; resubmission.

### SJ-2 Catalog Management
1. Create product (variants, attributes, images → S3 presigned URLs).
2. `ProductCreated` event → `search-service` indexes; admin moderation optional.
3. Edit price/stock → `ProductUpdated` / `InventoryAdjusted` events.
4. Product approval status workflow (admin can suspend).

### SJ-3 Order Fulfilment
1. New order notification (`OrderConfirmed` consumer in seller dashboard via SSE/Socket.IO).
2. Seller dashboard: accept → pick/pack → mark shipped with tracking number.
3. `ShipmentCreated` event → customer notified; `OrderDelivered` closes loop.
4. Returns coordination (advanced): approve/reject return, trigger refund saga step.

### SJ-4 Analytics & Payouts
- Sales analytics dashboards (advanced); commission/payout reports from settlement events.

---

## 2.3 Admin Journeys

### AJ-1 Platform Operations
1. Dashboard: GMV, orders, active sellers, queue depths, DLQ counts.
2. User management: view/suspend customers; role assignment (RBAC matrix enforced server-side).
3. Seller verification queue → approve/reject.
4. Product moderation: search, suspend, bulk actions.
5. Commission config, coupons/promotions (advanced), platform settings.
6. Audit log viewer: who changed what, when (immutable audit collection).
7. **Event recovery console**: inspect DLQ, view failed events, retry/replay, consumer health,
   message metrics — backed by `analytics-service`/ops APIs reading RabbitMQ management API + outbox tables.

### AJ-2 Super Admin
- Same role; elevated permissions: commission overrides, role grants, infra-level config.
  Enforced via permission flags, not a separate role (§4.3 source doc).

---

## 2.4 Warehouse Manager Journeys

Scoped strictly to assigned warehouses (`warehouseIds` claim in JWT).

### WJ-1 Receiving & Stock
1. Receive stock → `inventory-service` `StockReceived`/adjustment events; variance logged.
2. Stock adjustments with reason codes; cycle-count reconciliation.
3. Low-stock alerts → notification to seller/admin.

### WJ-2 Fulfilment Support
1. View reservations allocated to their warehouse.
2. Picking/packing status updates → events consumed by order-service.
3. Stock transfers between warehouses → `StockTransferred` saga-lite (two-phase commit via events).
4. Damaged/returned stock handling → quarantine state.

### WJ-3 Reporting
- Warehouse performance: throughput, accuracy, transfer times.

---

## 2.5 Cross-cutting journeys

- **Payment failure recovery:** `PaymentFailed` → saga compensates → customer notified → retry with new payment method reuses order.
- **Event replay:** admin replays `ProductCreated` after search outage → consumers idempotent, no duplicates.
- **Flash sale (advanced):** N users hit limited stock → Redis atomic reservation + inventory confirm; oversell = 0 by design.
