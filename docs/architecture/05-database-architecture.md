# 05 — Database Architecture & Data Flow

MongoDB Atlas, **database-per-service** (§12). Mongoose ODM, strict schemas, versioned.

> **Updated doc note:** "PostgreSQL (use where applicable)" is now permitted.
> Policy: MongoDB stays the default per-service store. PostgreSQL is introduced only
> where a workload is genuinely relational/reporting-heavy — current candidates:
> `analytics_db` aggregates (optional), AI eval datasets, and possibly vector storage
> (pgvector) if Atlas Vector Search proves limiting. Any Postgres adoption gets its
> own database-per-service schema, migrations, and an entry in §5.1 before use.

## 5.1 Database ownership matrix

| Database | Service | Key collections | Notes |
|---|---|---|---|
| `auth_db` | auth-service | `users`(credentials), `refresh_tokens`, `login_attempts`, `outbox`, `inbox` | Password hashes (argon2id), token families |
| `user_db` | user-service | `profiles`, `addresses`, `role_bindings`, `preferences`, `outbox`, `inbox` | Roles: CUSTOMER/SELLER/ADMIN/WAREHOUSE_MANAGER (+ flags) |
| `seller_db` | seller-service | `sellers`, `storefronts`, `verification_requests`, `commissions`, `payouts`, `outbox`, `inbox` | PII of business owners — encrypt at rest (Atlas default + field-level for tax IDs) |
| `product_db` | product-service | `products`, `variants`, `categories`, `attributes`, `media`, `reviews`, `outbox`, `inbox` | Rich embedded docs for variants; text index for fallback search |
| `cart_db` | cart-service | `carts`, `wishlist_items`, `price_snapshots`, `outbox`, `inbox` | TTL index on abandoned carts (30d) |
| `inventory_db` | inventory-service | `warehouses`, `stock_levels`, `reservations`, `transfers`, `adjustments`, `reconciliations`, `outbox`, `inbox` | **Stock mutations only via atomic ops** (see §5.4) |
| `order_db` | order-service | `orders`, `order_items`, `saga_instances`, `saga_steps`, `outbox`, `inbox` | Order = aggregate root; status state machine |
| `payment_db` | payment-service | `payment_intents`, `transactions`, `refunds`, `provider_events`, `idempotency_keys`, `outbox`, `inbox` | **No PAN** — provider tokens only |
| `shipping_db` | shipping-service | `shipping_methods`, `shipments`, `tracking_events`, `outbox`, `inbox` | Carrier adapter interface |
| `notification_db` | notification-service | `notifications`, `templates`, `deliveries`, `preferences`, `outbox`, `inbox` | Dedup via `idempotency_key` |
| `search_db` | search-service | `search_index` (denormalized product docs), `synonyms`, `outbox`, `inbox` | Rebuildable from product events |
| `reco_db` | recommendation-service | `product_vectors`, `interaction_events`, `feature_store`, `outbox`, `inbox` | Embeddings + behavioral aggregates |
| `analytics_db` | analytics-service | `events_raw`(TTL), `daily_metrics`, `seller_metrics`, `ops_metrics`, `inbox` | High-volume ingest; TTL 90d raw |
| `ai_db` | ai-assistant-service | `conversations`, `messages`, `rag_chunks`(metadata), `eval_runs`, `outbox`, `inbox` | Vectors live in Atlas Vector Search or pgvector-equivalent — see AI doc |

`outbox`/`inbox` collections exist in **every** service DB (§08 doc).

## 5.2 Indexing strategy (per service, key examples)

| Collection | Indexes |
|---|---|
| `products` | `{status:1, categoryId:1, price:1}`, `{sellerId:1}`, text `{name,description}`, TTL none |
| `stock_levels` | unique `{warehouseId:1, productId:1, variantId:1}` — **the** oversell guard |
| `reservations` | `{status:1, expiresAt:1}` TTL-ish sweep; `{orderId:1}` unique partial |
| `orders` | `{customerId:1, createdAt:-1}`, `{status:1, createdAt:-1}`, `{sellerId:1}` per split order |
| `payment_intents` | unique `idempotencyKey`; `{orderId:1}` |
| `search_index` | Atlas Search index on name/description/brand/category; `{categoryId,price}` for filters |
| `notifications` | `{userId:1, read:1, createdAt:-1}` |
| `analytics events_raw` | `{eventType:1, occurredAt:-1}`, TTL `occurredAt` 90d |

Rule: every query pattern in a service has a supporting index; review via
`explain()` in integration tests for hot paths.

## 5.3 Data flow patterns

1. **Command flow:** API → service → own DB txn (domain write + outbox row) → relay → RabbitMQ.
2. **Event propagation:** consumers write to their DB **and** their inbox/outbox atomically.
3. **Read models:** search, analytics, notifications, dashboards are projections fed by events.
   They may lag; UI shows "updating…" where freshness matters.
4. **Cross-service references:** store foreign IDs only (e.g., `order.sellerId`,
   `product.sellerId`); never embed other services' mutable data beyond display snapshots
   (denormalized name/price at purchase time for audit integrity).

## 5.4 Inventory integrity (critical)

- `stock_levels.available` mutated **only** via atomic `findOneAndUpdate` with
  `available: {$gte: qty}` guard, or Mongo transactions where multi-doc.
- Reservations: `reserved` field + expiry timestamps; Redis holds a short-lived lock per
  `{productId}:{warehouseId}` during flash sales; authoritative decrement in Mongo.
- Reconciliation job (scheduled) compares `available+reserved` vs ledger of
  reservations/transfers; emits `InventoryDiscrepancy` alert event.

## 5.5 Redis usage (namespaced `nc:`)

| Key pattern | Purpose | TTL |
|---|---|---|
| `nc:cache:product:{id}` | catalog read cache | 5–15 min, invalidated by `ProductUpdated` consumer |
| `nc:lock:inv:{pid}:{vid}:{wid}` | flash-sale reservation lock | 10 s |
| `nc:ratelimit:{scope}:{id}` | fixed-window counters | window+1 |
| `nc:idem:{service}:{key}` | API idempotency cache | 24 h |
| `nc:sess:rt:{family}` | refresh-token family state | session lifetime |
| `nc:reco:hot:{sku}` | recommendation cache | 10 min |

Durable records (orders, payments, stock ledger) **never** live only in Redis (§12).

## 5.6 Transactions & consistency boundaries

- **Within a service:** Mongo multi-doc transactions where needed (order + outbox).
- **Across services:** Saga (checkout), event-carried state transfer, reconciliation jobs.
- MongoDB Atlas: replica set required for transactions — confirmed in infra doc.
