# NexusCommerce — Architecture Package (Pre-Implementation Baseline)

Produced per `docs/NexusCommerce.docx` **§23 — First Task: Architecture Before Coding**.
**No application code has been written.** This package is the approval artifact.

## Document index

| File | Covers (§23 requirement) |
|---|---|
| `01-requirements-and-mvp.md` | Business requirements analysis; MVP vs advanced classification; NFRs; risks summary |
| `02-user-journeys.md` | Customer, Seller, Admin, Warehouse Manager journeys + cross-cutting flows |
| `03-high-level-architecture.md` | High-level architecture diagram; style; request flows; ADR summary |
| `04-microservices-and-responsibility-matrix.md` | Microservices diagram; 15-service responsibility matrix; comms rules; shared packages |
| `05-database-architecture.md` | Database-per-service ownership; indexing; data flow; Redis usage; txn boundaries |
| `06-rabbitmq-topology-and-events.md` | Exchange/queue/routing design; full event catalog; reliability features |
| `07-distributed-checkout-saga.md` | Checkout saga diagram (happy + failure paths); steps, timeouts, compensation, dedupe |
| `08-outbox-inbox-and-reliability.md` | Outbox/Inbox design; idempotency layers; failure recovery; self-healing console |
| `09-ai-architecture.md` | AI assistant, semantic search, RAG, recommendations, fraud prototype, eval harness |
| `10-security-and-rbac.md` | AuthN/Z, JWT+refresh rotation, RBAC matrix, warehouse scoping, threat model |
| `11-monorepo-and-local-development.md` | Monorepo structure; tooling; Docker Compose dev architecture; testing infra |
| `12-aws-deployment.md` | AWS architecture diagram; service design; environments; CI/CD; cost estimates; DR |
| `13-roadmap-and-acceptance-criteria.md` | 17-phase roadmap mapped to doc §20 with per-phase acceptance criteria |
| `14-tradeoffs-risks-costs.md` | ADR trade-offs, risk register, cost notes, open decisions for stakeholder |

## How to review

1. Read `01` → `03` for the big picture.
2. `04`–`08` are the distributed-systems core — the differentiating engineering.
3. `09`–`12` cover AI, security, local dev, and cloud.
4. `13`–`14` for plan & decisions.

## Approval checklist (§23)

- [ ] Business requirements analysis — `01`
- [ ] MVP vs advanced classification — `01` §4
- [ ] User journeys (4 roles) — `02`
- [ ] High-level architecture diagram — `03`
- [ ] Microservices architecture diagram — `03`, `04`
- [ ] Service responsibility matrix — `04`
- [ ] Database ownership & data flow — `05`
- [ ] RabbitMQ exchange/queue/routing design — `06`
- [ ] Distributed checkout Saga diagram — `07`
- [ ] Outbox & Inbox design — `08`
- [ ] AI architecture — `09`
- [ ] Security & RBAC architecture — `10`
- [ ] Monorepo folder structure — `11`
- [ ] Local development & Docker architecture — `11`
- [ ] AWS deployment architecture — `12`
- [ ] Roadmap & acceptance criteria — `13`
- [ ] Architectural decisions, trade-offs, risks, costs — `14` + ADR tables

**Next step after approval:** Phase 2 — monorepo scaffolding (no product code yet).
