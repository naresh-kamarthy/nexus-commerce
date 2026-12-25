# 07 — Distributed Checkout Saga

The flagship differentiating feature (§10.A). Implements §9 Saga Pattern for the
Order → Inventory → Payment flow with compensation, timeouts, and duplicate protection.

## 7.1 Design choice: **orchestrated saga with event-driven steps**

- **order-service owns the saga** (orchestrator) — it creates the order and persists
  `saga_instances` / `saga_steps` in `order_db`.
- Steps are executed by **command events** on `nexus.commands` (direct exchange) and
  completed by **domain events** on `nexus.events`.
- Chosen over choreography-only because: checkout needs a single authority for
  compensation ordering, timeout handling, and a customer-visible status — choreography
  would scatter that logic. Hybrid: orchestrator decides, services execute.

## 7.2 Actors & commands

| Command (direct exchange `nexus.commands`) | Routing key | Target |
|---|---|---|
| `inventory.reserve-requested` | `inventory.reserve` | inventory-service |
| `payment.authorize-requested` | `payment.authorize` | payment-service |
| `payment.capture-requested` | `payment.capture` | payment-service |
| `payment.void-requested` | `payment.void` | payment-service |
| `shipping.quote-requested` | `shipping.quote` | shipping-service |
| `notification.dispatch-requested` | `notify.dispatch` | notification-service |

Each command carries `sagaId`, `stepId`, `correlationId`, `idempotencyKey`, deadline.

## 7.3 Happy path sequence

```mermaid
sequenceDiagram
    participant C as Customer
    participant GW as API Gateway
    participant O as order-service (Saga)
    participant I as inventory-service
    participant P as payment-service
    participant SH as shipping-service
    participant N as notification-service
    participant RMQ as RabbitMQ

    C->>GW: POST /v1/checkout
    GW->>O: forward (JWT)
    O->>O: txn: create orders (PENDING) + saga_instance + outbox(OrderCreated)
    O-->>RMQ: OrderCreated (via outbox relay)
    RMQ->>I: order.created
    RMQ->>P: order.created
    I->>RMQ: InventoryReserved (or InventoryReservationFailed)
    P->>RMQ: PaymentInitiated → PaymentAuthorized (mock capture=authorize)
    O->>O: saga reacts: all steps OK → status CONFIRMED
    O-->>RMQ: OrderConfirmed
    RMQ->>SH: order.confirmed → ShipmentCreated later
    RMQ->>N: notify customer
    O-->>C: 201 { orderIds[], sagaId }
```

## 7.4 Step machine (per split order — multi-seller produces N sub-orders)

```
CREATED → RESERVING → RESERVED → PAYING → AUTHORIZED → CONFIRMED
                 │           │         │
                 ▼           ▼         ▼
            COMPENSATING ←────────────┘  (any failure/timeout)
                 │
                 ▼
            FAILED → (notify customer, release/void)
```

| Step | Forward action | Success event | Failure event | Compensation |
|---|---|---|---|---|
| reserve | `inventory.reserve-requested` | `InventoryReserved` | `InventoryReservationFailed` | n/a (first step) |
| authorize | `payment.authorize-requested` | `PaymentAuthorized` | `PaymentFailed` | release reservation |
| confirm | local persist + `OrderConfirmed` | — | — | void auth + release |
| capture | `payment.capture-requested` (on ship or auto) | `PaymentSucceeded` | `PaymentFailed` | refund flow |

## 7.5 Failure & timeout handling

- **Each step has a deadline** (reserve 30s, authorize 60s). A **saga reaper job**
  (in order-service, every 15s) scans `saga_instances` where `deadline < now` and
  `status=IN_PROGRESS` → marks step timed out → triggers compensation path.
- **Compensation ordering:** reverse order — void payment → release inventory →
  cancel order → notify. Each compensation itself is idempotent and retried via
  the commands retry-queue chain; after max attempts → DLQ + admin alert.
- **Partial failure (multi-order checkout):** each seller sub-order is its own saga.
  One failing does not roll back others; customer sees per-order status. Refund/
  compensation scoped per sub-order.
- **Duplicate delivery:** every command/event carries `idempotencyKey`; consumers'
  inbox dedupes; order-service saga steps check `step.status` before acting.

## 7.6 Duplicate payment protection

- `payment-service` enforces unique `idempotencyKey` per `payment_intent` (Mongo unique index).
- Saga issues `payment.authorize-requested` with deterministic key `sagaId:orderId:authorize`.
- Duplicate command delivery → same intent returned, no second auth.
- Provider webhook events (`PaymentSucceeded` etc.) matched by `providerEventId`
  stored in `provider_events` — replayed webhooks are no-ops.

## 7.7 State storage (order_db)

```js
saga_instances: {
  sagaId, orderId, type: "CHECKOUT", status,
  steps: [{ stepId, name, status, deadline, attempts, lastError }],
  version, createdAt, updatedAt
}
```
Optimistic locking via `version` to survive concurrent event processing.

## 7.8 Testing strategy for the saga (§16 distributed systems testing)

| Scenario | Test |
|---|---|
| Happy path multi-seller | integration: full stack w/ Testcontainers |
| Inventory insufficient | unit + integration → compensation verified |
| Payment timeout | fault-injection consumer delay → reaper compensates |
| Duplicate `OrderCreated` delivery | publish twice → single reservation |
| Duplicate payment webhook | replay → single capture |
| RMQ disconnect mid-saga | kill broker → outbox buffers → resume on reconnect |
| Concurrent same-cart checkout | two sessions → one wins reservation, other fails cleanly |
| k6 flash sale | 200 VU burst on 10-unit SKU → exactly 10 orders, 0 oversell |

## 7.9 Sequence — failure path

```mermaid
sequenceDiagram
    participant O as order-service
    participant I as inventory-service
    participant P as payment-service
    participant RMQ as RabbitMQ

    O->>RMQ: OrderCreated
    RMQ->>I: order.created → InventoryReserved ✓
    RMQ->>P: order.created → PaymentFailed (card declined)
    P-->>RMQ: PaymentFailed
    RMQ->>O: payment.failed
    O->>O: step PAYING failed → COMPENSATING
    O->>RMQ: inventory.release-requested (compensation)
    RMQ->>I: release → InventoryReleased
    O->>RMQ: OrderCancelled / OrderFailed + outbox
    O->>RMQ: notify.dispatch-requested
```
