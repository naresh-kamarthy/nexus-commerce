# 03 — High-Level Architecture

## 3.1 System context

```mermaid
flowchart LR
    subgraph Clients
        CW[Customer Web App<br/>React 19 + Vite]
        SD[Seller Dashboard]
        AD[Admin Dashboard]
        WD[Warehouse Dashboard]
    end

    subgraph Edge
        CF[CloudFront + S3<br/>static hosting]
        ALB[Application Load Balancer]
    end

    subgraph Platform["NexusCommerce Platform"]
        GW[API Gateway Service]
        AUTH[Auth Service]
        subgraph Services["Domain Microservices"]
            US[User] --- SV[Seller] --- PR[Product]
            CT[Cart] --- INV[Inventory] --- OR[Order]
            PAY[Payment] --- SHP[Shipping] --- NTF[Notification]
            SRC[Search] --- REC[Recommendation]
            ANS[Analytics] --- AI[AI Assistant]
        end
        RMQ[(RabbitMQ<br/>events)]
        RD[(Redis<br/>cache / locks / rate-limit)]
        MDB[(MongoDB Atlas<br/>per-service DBs)]
    end

    subgraph External
        LLM[LLM Provider API]
        VEC[Vector Store / Atlas Search]
        PAYP[Payment Provider]
        MAIL[Email Provider]
        S3F[S3 - media files]
    end

    CW & SD & AD & WD --> CF --> ALB --> GW
    GW --> AUTH
    GW --> Services
    Services <-->|sync REST| Services
    Services -->|events| RMQ
    RMQ -->|events| Services
    Services --> MDB
    Services --> RD
    AI --> LLM
    AI --> VEC
    PAY --> PAYP
    NTF --> MAIL
    PR --> S3F
```

## 3.2 Architectural style

- **Microservices** — 15 independently deployable services (§7 source doc).
- **Database-per-service** — each service owns its MongoDB database; no cross-service DB reads (§12).
- **Sync vs async** — REST (via API Gateway for external, service-to-service HTTP with internal auth for synchronous needs); **RabbitMQ for all domain events** (§7, §8).
- **Event-driven backbone** — every significant state change publishes a versioned event (§8).
- **Distributed transactions** — Saga orchestration + Transactional Outbox + Inbox + idempotency (§9).
- **CQRS-lite** — read-heavy surfaces (catalog search, dashboards) served from dedicated read models/search indexes fed by events, not by querying other services' DBs.

## 3.3 Request flows (two canonical examples)\n
### Catalog read (sync path)
```
Browser → CloudFront/ALB → API Gateway (JWT verify, rate limit)
       → product-service GET /products → Redis cache → MongoDB
       → response (+ Socket.IO not needed)
```

### Order placement (async/event path)
```
Customer → API GW → order-service POST /orders/checkout
  order-service: create order docs (status=PENDING) + write Outbox rows (same txn)
  Outbox publisher → RabbitMQ: OrderCreated
  inventory-service consumer: reserve stock → InventoryReserved / InventoryReservationFailed
  payment-service consumer: authorize payment → PaymentInitiated/PaymentSucceeded/PaymentFailed
  order-service saga coordinator reacts → OrderConfirmed or compensations
  → notification-service consumes → emails/push; search/analytics consume for read models
```

## 3.4 Cross-cutting layers (implemented per service)

| Layer | Implementation |
|---|---|
| API | Express + TypeScript strict; Zod validation; OpenAPI 3.1 spec per service |
| AuthN | JWT access (RS256 or HS256 w/ rotation) + refresh tokens |
| AuthZ | RBAC middleware + resource-level checks (warehouse scoping) |
| Messaging | `packages/event-contracts` schemas (versioned) + shared RabbitMQ client lib |
| Persistence | Mongoose + outbox/inbox collections; Redis for cache/locks |
| Observability | pino structured logs, correlation-id middleware, OpenTelemetry traces, Prometheus `/metrics` |
| Resilience | timeouts, retries w/ exponential backoff + jitter, circuit breaker (opossum), graceful shutdown |
| Health | `/health/live`, `/health/ready` (checks Mongo, Redis, RMQ connection) |

## 3.5 Deployment units

Each service = one Docker image, one Node process (cluster mode optional), stateless.
State lives in MongoDB (per-service DB), Redis (shared but namespaced per service),
RabbitMQ (shared broker, per-service queues/exchanges bound by routing keys).
Frontend apps = static bundles on S3 + CloudFront.

## 3.6 Key architectural decisions (ADR summary — full detail in `14-...`)

| # | Decision | Choice | Rationale |
|---|---|---|---|
| D1 | Sync inter-service comms | REST + internal JWT | Simplicity; saga avoids distributed tx |
| D2 | Event broker | RabbitMQ | Doc mandate; DLX/DLX, TTL, confirms, management UI for recovery console |
| D3 | API style | REST + OpenAPI | Doc mandate |
| D4 | DB | MongoDB (Atlas) | Doc mandate; flexible catalog schema; per-service DBs |
| D5 | Cache/locks | Redis | Doc mandate; reservations, rate limit, sessions |
| D6 | Frontend | 3 apps in monorepo | Doc §13; shared UI package later if needed |
| D7 | Auth tokens | JWT access + rotating refresh | Doc §15 |
| D8 | Search | Mongo Atlas Search (keyword) → vector/semantic later | Cost/phased |
| D9 | Payment | Razorpay adapter (test mode) + mock provider for dev/CI | No PAN storage; testability |
| D10 | Monorepo | pnpm workspaces (turbo deferred — §19 baseline) | §19-exact structure; add turbo only if needed |
| D11 | LLM provider | Google Gemini (`@google/genai`) | Stakeholder decision; `LLMProvider` interface allows swaps |
| D12 | IaC / AWS timing | Deferred — provision at project completion | Stakeholder decision |
| D13 | API style | **REST primary** (§14 mandates RESTful + OpenAPI); GraphQL permitted *where applicable* — e.g. a BFF read layer for dashboards if REST chatters; not for commands/writes | Updated doc allows GraphQL; REST keeps contract simplicity for 15 services |
| D14 | PostgreSQL | MongoDB remains default per-service store; **PostgreSQL used where applicable** — analytics/aggregation-heavy read models and AI eval datasets are candidates (pgvector also an option for embeddings if Atlas Vector Search is unsuitable) | Updated doc addition; avoids forcing Mongo for relational/reporting workloads |
