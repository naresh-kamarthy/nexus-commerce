# 06 — RabbitMQ Topology, Event Contracts & Messaging Design

Implements §8 of the source document completely.

## 6.1 Exchange design

Naming convention: `{domain}.{type}` — types: `commands`, `events`, `notifications`, `dlx`.

| Exchange | Type | Durable | Purpose |
|---|---|---|---|
| `nexus.events` | **topic** | yes | All domain events. Routing key = `{aggregate}.{event}` e.g. `order.created` |
| `nexus.commands` | **direct** | yes | Service-to-service imperative commands needing guaranteed delivery e.g. `payment.capture-requested` |
| `nexus.notifications` | **fanout** | yes | Notification fan-out to all channel consumers |
| `nexus.dlx` | **topic** | yes | Dead-letter target for all failed messages (bound from each DLX) |
| Per-queue DLX | **direct** | yes | `{service}.{queue}.dlx` — each queue declares its own DLX for isolation |

Rationale: one topic exchange keeps topology simple; per-queue DLX isolates failure
domains so one poison queue can't stall others; fanout for notifications matches "every
service cares" semantics without binding explosion.

## 6.2 Queue design (per consumer service)

Each service declares queues like:

```
order.confirmed.queue        bound: order.confirmed        (order-service internals? actually order publishes; example below)
inventory.order-created.queue bound: order.created          → inventory-service
payment.order-created.queue   bound: order.created          → payment-service
search.product-events.queue   bound: product.#              → search-service
notification.events.queue     bound: # (via fanout exch)    → notification-service
analytics.events.queue        bound: # (via fanout exch)    → analytics-service
```

Queue arguments (all queues):
- `x-queue-type=quorum` (or classic+mirroring — decide at infra; quorum recommended)
- `x-dead-letter-exchange={service}.{queue}.dlx`
- `x-dead-letter-routing-key=failed`
- `x-message-ttl` per queue policy (e.g. commands 60s, events none)
- `x-max-length` safety cap + `x-overflow=reject-publish` on analytics hot queues? —
  prefer `drop-head` for telemetry, reject for financial (decision: financial queues reject-publish + alert)

Retry strategy: **delayed retry queues** — `{queue}.retry` with TTL 5s/30s/300s chain,
then DLX after N attempts. Implemented via `packages/messaging` retry helper.

## 6.3 Reliability features checklist (§8)

| Feature | Implementation |
|---|---|
| Durable queues/exchanges | `durable: true` everywhere |
| Persistent messages | `persistent: true` on all publishes |
| Publisher confirms | channel `confirmSelect()`; outbox relay waits for confirm before marking sent |
| Manual acks | consumers `noAck:false`; ack after DB commit; nack(requeue=false)→DLX on poison |
| Prefetch/concurrency | `prefetch=10` default per consumer; per-queue concurrency config |
| Retry queues | TTL-delayed retry chain per §6.2 |
| DLX/DLQ | per-queue DLX → `{service}.dlq` queues → surfaced in admin recovery console |
| Message TTL | per-queue policy |
| Idempotent consumers | `inbox` collection keyed by `eventId`+`consumer` (§08 doc) |
| Event versioning | `eventVersion` field in envelope; `packages/event-contracts` keeps v1 schemas; upcasters for old versions |
| Event replay | admin ops API republishes DLQ/archived events; consumers idempotent |

## 6.4 Event envelope (all events)

```json
{
  "eventId": "uuid",
  "eventType": "order.confirmed",
  "eventVersion": 1,
  "occurredAt": "ISO-8601",
  "correlationId": "req-...",
  "causationId": "event-or-command-id",
  "producer": "order-service",
  "aggregate": { "type": "Order", "id": "..." },
  "payload": { ... },
  "metadata": { "schema": "nexus/order/confirmed@1" }
}
```

## 6.5 Event catalog (§8 required list) — full schemas in `packages/event-contracts`

| Event | Producer | Consumers | Payload essentials |
|---|---|---|---|
| `UserRegistered` | auth | user, notification | userId, email, role hint |
| `SellerApproved` / `SellerRejected` | seller | product, search, notification, seller storefront | sellerId, status, reason |
| `ProductCreated/Updated/Deleted` | product | search, reco, cart(price snap invalidate), notification | productId, sellerId, price, status, version |
| `InventoryReserved` | inventory | order (saga), analytics | reservationId, orderId, lines[] |
| `InventoryReleased` | inventory | order, analytics | reservationId, reason |
| `InventoryAdjusted` | inventory | analytics, notification(low stock) | warehouseId, productId, delta, reason |
| `StockTransferred` | inventory | analytics | transferId, from/to wh, lines |
| `OrderCreated` | order | inventory, payment, analytics, notification | orderIds[] (split), customerId, lines[] |
| `OrderConfirmed` | order | seller, shipping, notification, analytics, reco | order details snapshot |
| `OrderStatusChanged` | order | notification, analytics, search? | orderId, from→to |
| `OrderCancelled` | order | inventory(release), payment(void), shipping, notification | orderId, reason |
| `PaymentInitiated` | payment | order, analytics | paymentIntentId, orderId, amount |
| `PaymentAuthorized` | payment | order | intentId, authCode |
| `PaymentSucceeded` | payment | order, notification, analytics | intentId, txnRef |
| **`PaymentFailed`** | payment | order, notification | intentId, errorCode |
| `ShipmentCreated` | shipping | order, notification | shipmentId, orderId, tracking |
| `OrderDelivered` | shipping→order | product(review prompt), seller, analytics | orderId |
| `RefundInitiated` | payment | order, notification | refundId, orderId, amount |
| `RefundCompleted` | payment | order, notification, analytics | refundId, status |
| `LowStockAlert` | inventory | notification, seller, analytics | warehouseId, productId, qty |
| `ReviewSubmitted` | product | product(aggregate), analytics | productId, rating |
| `AssistantInteraction` | ai | analytics | sessionId, intent, latency |
| `AuditLogged` | all (via audit lib) | analytics | actor, action, resource |

Consumer groups: each service binds **its own queue** per event type it needs —
no competing consumers across services.

## 6.6 Schema governance

- `packages/event-contracts` is the **only** place event payloads are defined (Zod schemas →
  TS types → JSON Schema for docs + contract tests).
- Contract tests: producer test publishes sample events; consumer test suite validates
  fixtures against schema — run in CI (§16 contract testing).
- Breaking changes ⇒ `eventVersion` bump + dual-publish transition window.
