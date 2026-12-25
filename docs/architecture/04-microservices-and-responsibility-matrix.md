# 04 — Microservices Architecture & Responsibility Matrix

15 services per §7 of the source document, plus shared packages. Boundaries follow
**bounded contexts**; each service owns its data and exposes versioned REST + events.

## 4.1 Service catalog

| Service | Port | Responsibility | Owns (DB) | Key REST APIs (prefix `/v1`) | Publishes | Consumes |
|---|---|---|---|---|---|---|
| **api-gateway** | 4000 | Edge routing, JWT verify, rate limit, CORS, request-id | — (Redis only) | proxies all `/v1/*` | — | — |
| **auth-service** | 4101 | Register/login, JWT issue, refresh rotation, password reset, sessions | `auth_db` | `/auth/*` | `UserRegistered` | — |
| **user-service** | 4102 | Profiles, addresses, roles binding, preferences | `user_db` | `/users/*` | `UserProfileUpdated` | `UserRegistered` |
| **seller-service** | 4103 | Seller onboarding, storefront, verification status, commission config, payouts | `seller_db` | `/sellers/*` | `SellerRegistered`, `SellerApproved`, `SellerRejected`, `CommissionAccrued` | `OrderConfirmed`, `OrderDelivered` |
| **product-service** | 4104 | Catalog, categories, attributes, variants, media metadata, reviews* | `product_db` | `/products/*`, `/categories/*` | `ProductCreated`, `ProductUpdated`, `ProductDeleted`, `ReviewSubmitted` | `SellerApproved`, `OrderDelivered` |
| **cart-service** | 4105 | Cart, wishlist, price snapshots at add-time | `cart_db` | `/cart/*`, `/wishlist/*` | `CartCheckedOut` | `ProductUpdated`, `ProductDeleted` |
| **inventory-service** | 4106 | Stock per warehouse, reservations, transfers, adjustments, reconciliation | `inventory_db` | `/inventory/*` | `InventoryReserved`, `InventoryReleased`, `InventoryAdjusted`, `StockTransferred`, `LowStockAlert` | `OrderCreated`, `OrderCancelled`, `OrderConfirmed` |
| **order-service** | 4107 | Orders, order splitting per seller, checkout saga orchestration, status machine | `order_db` | `/orders/*`, `/checkout/*` | `OrderCreated`, `OrderConfirmed`, `OrderCancelled`, `OrderStatusChanged` | `InventoryReserved`, `InventoryReservationFailed`, `InventoryReleased`, `PaymentSucceeded`, `PaymentFailed`, `PaymentAuthorized`, `ShipmentCreated`, `OrderDelivered` |
| **payment-service** | 4108 | Payment intents, auth/capture/void/refund via provider adapter (**Razorpay test mode** + mock for dev/CI), idempotency | `payment_db` | `/payments/*` | `PaymentInitiated`, `PaymentAuthorized`, `PaymentSucceeded`, `PaymentFailed`, `RefundInitiated`, `RefundCompleted` | `OrderCreated`, `OrderCancelled`, `RefundRequested` |
| **shipping-service** | 4109 | Shipping methods, rates, shipments, tracking, delivery confirmation | `shipping_db` | `/shipping/*` | `ShipmentCreated`, `ShipmentDelivered`, `OrderDelivered` | `OrderConfirmed`, `OrderCancelled` |
| **notification-service** | 4110 | Email/SMS/push/in-app notifications, templates, preferences | `notification_db` | `/notifications/*` | `NotificationSent` | all `*` domain events (fanout) |
| **search-service** | 4111 | Search index, keyword search API, filters, suggestions | `search_db` (index collections) | `/search/*` | `SearchIndexUpdated` | `ProductCreated/Updated/Deleted`, `SellerApproved` |
| **recommendation-service** | 4112 | Product similarity, "customers also bought", featured rails | `reco_db` (vectors/embeddings) | `/recommendations/*` | — | `ProductCreated`, `OrderConfirmed` (behavioral) |
| **analytics-service** | 4113 | Event ingestion → read models, dashboards data, DLQ/ops metrics API | `analytics_db` | `/analytics/*`, `/ops/*` | `AnalyticsSnapshot` | fanout of all domain events |
| **ai-assistant-service** | 4114 | LLM orchestration, RAG over catalog, tool-calling, fraud-risk scoring | `ai_db` (conversations, eval logs) | `/ai/*` | `AssistantInteraction` | catalog read APIs, order-status API (scoped) |

\* Reviews may initially live in product-service; extract if size demands.

## 4.2 Service dependency rules

- **Allowed sync calls:** gateway→any service; order→payment (payment status check);
  order→shipping (rate quote at checkout); ai→product/search (read APIs); seller→analytics (read).
- **Forbidden:** any service reading another service's DB; cyclic sync dependencies.
  Cross-domain data needs → consume events into local read models.
- **Saga participants** never call each other synchronously for state changes — they
  react to events (see `07-distributed-checkout-saga.md`).

## 4.3 Communication matrix

```mermaid
flowchart LR
    GW[API Gateway] -->|REST| ALL[All services]
    OR[order-service] -->|REST auth'd| PAY[payment-service]
    OR -->|REST auth'd| SHP[shipping-service]
    OR -->|REST auth'd| INV[inventory-service<br/>availability check only]
    AI[ai-assistant] -->|REST auth'd| PRD[product/search]
    AI -->|REST auth'd| ORD[order-service<br/>own-user status only]
    SVC[all services] -->|events| RMQ[(RabbitMQ)]
    RMQ -->|events| SVC
```

## 4.4 Shared packages (`packages/`)

| Package | Contents |
|---|---|
| `shared-types` | DTOs, enums, error codes, pagination types — consumed by apps & services |
| `event-contracts` | Versioned event schemas (Zod + JSON Schema + TS types), routing keys, exchange names — the **single source of truth** for messaging |
| `validation` | Shared Zod schemas (money, ObjectId, email, address) |
| `logger` | pino wrapper: JSON logs, correlation-id injection, redaction of PII/secrets |
| `testing-utils` | Testcontainers helpers (Mongo, Redis, RabbitMQ), factories, mock JWT |
| `http-client` *(add)* | Internal REST client: auth token propagation, timeouts, retries, circuit breaker |
| `messaging` *(add)* | RabbitMQ client: publisher confirms, outbox relay helpers, consumer framework w/ manual ack, prefetch, DLX wiring |

> Note: doc lists 5 packages; we add `http-client` and `messaging` because duplicating
> resilience/messaging code across 15 services violates DRY and the doc's own
> "avoid unnecessary dependencies / consistent error handling" rules.

## 4.5 Health, readiness, graceful shutdown (every service)

- `GET /health/live` — process alive.
- `GET /health/ready` — Mongo ping, Redis ping, RabbitMQ channel open.
- On `SIGTERM`: stop accepting, finish in-flight, close RMQ channel (nack unacked →
  requeue), flush outbox relay, close Mongo.
