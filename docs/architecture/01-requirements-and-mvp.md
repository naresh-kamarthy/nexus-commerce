# 01 — Business Requirements Analysis & MVP Classification

**Project:** NexusCommerce — Intelligent, AI-Powered, Event-Driven E-Commerce Platform
**Source:** `docs/NexusCommerce.docx` §1–§8, §23
**Status:** Architecture baseline — pending approval (no code before sign-off, per §23)

---

## 1. Business objective

Build a scalable, intelligent, event-driven, multi-vendor e-commerce marketplace connecting
**customers, sellers, warehouses, and administrators** through independently deployable
microservices. The platform must demonstrate enterprise engineering capability:

> **Delivery personas (§1, updated doc):** Principal Software Architect, Senior MERN
> Stack Developer, Microservices Engineer, RabbitMQ Specialist, Distributed Systems
> Engineer, AI/LLM Engineer, Database Architect, Security Engineer, QA Automation
> Engineer, AWS Cloud & DevSecOps Engineer, Technical Mentor, **Senior UI/UX Designer**.
> UI/UX rigor (design tokens, accessibility, loading/empty/error states) is a first-class
> deliverable across all three apps — see `11` and Phase 3+ frontend tasks.

- Distributed microservices architecture
- Reliable asynchronous communication (RabbitMQ)
- Distributed transaction management (Saga, Outbox, Inbox)
- High-concurrency, oversell-safe inventory
- AI-powered shopping (assistant, semantic search, recommendations, RAG)
- Real-time business intelligence
- Fault tolerance and self-recovery of event processing
- Secure payment processing (no raw card data stored)
- Automated AWS deployment with observability

## 2. Actors and roles

| Role | Description | Scope |
|---|---|---|
| **Customer** | Browses, purchases, tracks orders, reviews, uses AI assistant | Own data only |
| **Seller** | Manages storefront, catalog, inventory, orders, payouts | Own store only |
| **Admin** | Platform-wide moderation, config, monitoring, recovery | Platform-wide; Super Admin = elevated permissions on same role |
| **Warehouse Manager** | Stock receiving, allocation, picking/packing, transfers | Restricted to assigned warehouses |

## 3. Functional requirements by module (§5 of source doc)

| # | Module | Owning service(s) | MVP? |
|---|---|---|---|
| 1 | Authentication & Authorization | auth-service | **MVP** |
| 2 | Customer Management | user-service | **MVP** |
| 3 | Seller Management | seller-service | **MVP** |
| 4 | Product Catalog Management | product-service | **MVP** |
| 5 | Category & Attribute Management | product-service | **MVP** |
| 6 | Product Search & Discovery | search-service | **MVP** (keyword) / Advanced (semantic) |
| 7 | Shopping Cart | cart-service | **MVP** |
| 8 | Wishlist | cart-service | **MVP** |
| 9 | Product Comparison | customer-web (client) + product-service read API | **MVP** (client-side) |
| 10 | Inventory Management | inventory-service | **MVP** |
| 11 | Multi-Warehouse Management | inventory-service | **MVP** (single-warehouse alloc OK; multi-wh advanced) |
| 12 | Order Management | order-service | **MVP** |
| 13 | Checkout Management | order-service (+ saga) | **MVP** |
| 14 | Payment Management | payment-service | **MVP** (mock provider first, real provider adapter later) |
| 15 | Shipping & Delivery | shipping-service | **MVP** (manual carrier integration, tracking webhook later) |
| 16 | Returns & Refunds | order-service + payment-service | Advanced (basic cancel in MVP) |
| 17 | Reviews & Ratings | product-service (embedded) / review events | Advanced |
| 18 | Coupons & Promotions | promotion-service* or order-service | Advanced |
| 19 | Loyalty & Rewards | promotion-service* | Advanced |
| 20 | Seller Commission & Settlement | seller-service + analytics events | Advanced (reporting MVP-lite) |
| 21 | Notifications | notification-service | **MVP** (in-app + email stub; SMS/push later) |
| 22 | Customer Support | support-service* or ticket module in user-service | Advanced |
| 23 | Analytics & Reporting | analytics-service | Advanced (basic dashboards MVP) |
| 24 | AI Shopping Assistant | ai-assistant-service | Advanced |
| 25 | Recommendation Engine | recommendation-service | Advanced |
| 26 | Administration & Audit | admin APIs across services + audit log | **MVP** (core), full audit advanced |

\* Services marked `*` may initially live as modules inside an existing service and be
extracted later — see §4 trade-offs. The doc lists 15 services; we keep that boundary but
allow phased internal implementation.

## 4. MVP vs Advanced classification

### MVP (Phase 1–9 deliverable — "transactable marketplace")

A customer can register → browse → search → cart → checkout → pay (mock) → order tracked;
a seller can onboard → list products → receive orders → mark shipped; an admin can
approve sellers/products and monitor; a warehouse manager can adjust stock.

**MVP must already include the differentiating backbone:**
- Microservices + API Gateway + database-per-service
- RabbitMQ events + Outbox/Inbox + idempotency (even if feature set is small)
- Saga-based checkout with compensation (this IS the core demo)
- Inventory reservation with oversell protection (Redis + Mongo)
- RBAC incl. warehouse scoping
- Docker Compose local dev, CI pipeline, tests (unit/integration/e2e core flows)
- Basic admin event-recovery dashboard (DLQ inspection/replay)

### Advanced (Phase 10–17)

Semantic search, RAG assistant, recommendation engine, fraud-risk prototype, flash-sale
engine under k6 load, coupons/loyalty/commissions, returns/exchanges, multi-currency/tax,
subscriptions/memberships, bundles/backorders, full audit & BI dashboards, OpenTelemetry
tracing, AWS production deployment, cost-optimized infra.

## 5. Non-functional requirements (NFRs)

| NFR | Target |
|---|---|
| Correctness | No oversell, no double-charge, no lost events (outbox) |
| Consistency | Eventual consistency across services; strong consistency within aggregates |
| Availability | Each service independently deployable; graceful degradation (catalog up if recommender down) |
| Performance | p95 catalog API < 300 ms; checkout saga < 5 s; support 100 concurrent checkouts on dev infra |
| Scalability | Horizontal scaling of stateless services; RabbitMQ quotas; Mongo indexes per query patterns |
| Security | JWT + refresh rotation, RBAC, warehouse scoping, no PAN storage, secrets in Secrets Manager |
| Observability | Correlation IDs end-to-end, structured logs, metrics, DLQ dashboard |
| Testability | Every service unit + integration tested; contract tests on events; k6 perf suite |

## 6. Key risks & mitigations (summary — detail in `14-tradeoffs-risks-costs.md`)

- **Scope size** — 15 services is large; mitigate with modular monolith→service extraction? **Decision: keep true microservices from Phase 4 but implement thin services first.**
- **Distributed tx complexity** — mitigate with well-tested saga + outbox reference implementation before feature breadth.
- **AI cost/latency** — provider abstraction, caching, evaluation harness before rollout.
- **AWS cost** — dev/staging minimal footprint; cost estimates in deployment doc.
