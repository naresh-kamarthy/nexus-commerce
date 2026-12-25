# 08 — Transactional Outbox, Inbox Pattern & Failure Recovery

Implements §9 of the source document: reliable event production/consumption,
idempotency, eventual consistency, and self-recovering event processing (§10.C).

## 8.1 Transactional Outbox (publisher side)

**Problem:** writing to Mongo and publishing to RabbitMQ can't be atomic.
**Solution:** domain write + outbox row in **one Mongo transaction**; a relay process
delivers to RabbitMQ with publisher confirms.

### Schema (`{service}_db.outbox`)

```js
{
  _id: ObjectId,
  eventId: UUID,            // same as envelope eventId
  exchange: "nexus.events",
  routingKey: "order.created",
  payload: {...envelope...},
  status: "PENDING" | "SENT" | "FAILED",
  attempts: 0,
  nextAttemptAt: Date,
  createdAt: Date,
  sentAt: Date
}
```

### Relay (`packages/messaging` — `OutboxRelay`)

1. Every service runs an embedded relay worker (or sidecar process in same container).
2. Poll `outbox` for `status=PENDING AND nextAttemptAt<=now` (batch 100, every 500ms;
   or Mongo change-stream for lower latency — decision: **poll first**, change streams later).
3. Publish with `persistent:true` + publisher confirms.
4. On confirm → `status=SENT`. On nack/timeout → `attempts++`,
   `nextAttemptAt = now + min(2^attempts * 1s, 5m)` exponential backoff + jitter.
5. After 10 failed attempts → `status=FAILED` + emit internal alert metric;
   surfaced in admin ops console for manual replay.
6. Relay uses `findOneAndUpdate` claim (`status: PENDING→SENDING` w/ lock token) so
   multiple replicas don't double-publish; `eventId` is deterministic → consumers
   dedupe anyway.

### Why not CDC (Debezium)?

Adds infra complexity (Kafka Connect or Mongo connector). Outbox table is portable,
debuggable in any Mongo client, and sufficient at this scale. Revisit if throughput
exceeds ~1k events/s sustained.

## 8.2 Inbox Pattern (consumer side)

**Problem:** RabbitMQ is at-least-once; consumers must not double-apply.
**Solution:** every consumer records processed `eventId`s before/with its domain write.

### Schema (`{service}_db.inbox`)

```js
{ _id: UUID /* eventId */, consumer: "inventory-service", processedAt: Date }
```
Unique index on `{_id, consumer}` (or compound unique `{eventId, consumer}`).

### Consumer flow (`packages/messaging` — `EventConsumer`)

```
1. Receive message (manual ack, prefetch=10)
2. Check inbox: eventId already processed? → ack, skip
3. BEGIN Mongo txn:
     a. insert inbox row
     b. run handler (domain writes)
   COMMIT
4. ack message
5. On handler error → abort txn → nack(requeue via retry chain) → after max → DLX
```

Atomicity of (inbox insert + domain write) guarantees **exactly-once effect** despite
at-least-once delivery. For handlers that can't fit one txn (external calls like
payment provider), use **idempotent command pattern**: store `providerEventId`/
`idempotencyKey` first, then call provider, then finalize — replay-safe.

## 8.3 Idempotency layers (defense in depth)

| Layer | Mechanism |
|---|---|
| Message | `eventId` dedupe via inbox |
| Command | `idempotencyKey` unique index (payment intents, refunds, reservations) |
| API | `Idempotency-Key` header support on POST /orders, /payments |
| Provider | store `providerEventId`; webhook replays are no-ops |
| Saga | step status machine — completed steps never re-execute |

## 8.4 Failure recovery & self-healing (§10.C)

### Components

1. **DLQ per consumer queue** → `{service}.{queue}.dlq` queues.
2. **Ops API in analytics-service** (`/v1/ops/*`, admin-only):
   - `GET /ops/dlq` — list DLQ messages across services (queries RabbitMQ Management HTTP API)
   - `GET /ops/dlq/:queue/:msgId` — inspect payload
   - `POST /ops/dlq/:queue/:msgId/retry` — republish to original exchange/routing key
   - `POST /ops/dlq/:queue/:msgId/discard` — dead-letter to archive + ack
   - `GET /ops/consumers/health` — consumer lag, prefetch, last-ack age per queue
   - `GET /ops/outbox/failed` — failed outbox rows per service (via ops read API)
   - `POST /ops/events/replay` — republish an event range by type/time window
3. **Admin dashboard "Event Recovery" console** consumes these APIs.
4. **Reconciliation jobs** (per service, scheduled):
   - outbox stuck `SENDING` > 5min → reset to `PENDING`
   - reservations past `expiresAt` → release + `InventoryReleased`
   - saga steps past deadline → reaper (§07)
   - payment intents AUTHORIZED but no capture/void after 24h → alert
5. **Metrics:** messages in/out, ack latency, retry counts, DLQ depth,
   consumer lag — Prometheus → Grafana + alerting (CloudWatch alarms in AWS).

### Recovery runbook (docs to be produced in Phase 15+)

- Poison message: inspect → fix handler or schema → retry; if permanently bad → discard with audit note.
- Broker outage: publishers buffer in outbox (no loss); consumers resume on reconnect.
- Mongo outage: services go unready → ALB drains → recovery on restore; outbox preserves intent.
- Event replay after fix: replay DLQ range; idempotent consumers make it safe.

## 8.5 Eventual consistency notes

- Read models (search index, analytics, notifications, dashboards) lag by design.
- Customer-facing "freshness-critical" reads (cart price, stock at checkout) go to
  the **authoritative service synchronously** at command time — never trust a stale
  read model for a decision that mutates state.
- Order status shown to customer = order-service (authoritative), not the analytics projection.
