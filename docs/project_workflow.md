# NexusCommerce — Weekly Project Workflow

17 roadmap phases (`docs/architecture/13`) compressed into **12 working weeks**.
Aggressive but gated: every week still ends with working features + tests +
acceptance criteria; no phase starts before the previous gate passes.
AWS deployment (Phase 16) executes at project completion per stakeholder decision.

**Legend:** ✅ done · 🔵 in progress · ⬜ pending
**Current status:** Phase 1 ✅ · Phase 2 🔵 (functionally complete — pending commit/CI)

> If schedule slips: descope in this order — fraud-risk prototype → recommendation
> v2 → coupons/loyalty → multi-currency. Never descope saga correctness, security,
> or tests.

---

## Week 1 — Phase 1 ✅ + Phase 2 🔵

- **P1:** architecture package approved (`docs/architecture/01–14`) ✅
- **P2:** pnpm monorepo (§19-exact), TS strict, shared packages, 15 service
  skeletons + gateway proxy, docker-compose infra, CI workflow ✅
- Remaining: git commit + push (CI green), infra health re-verified

**Gate:** `pnpm install && pnpm dx:up && pnpm dev` on clean clone; gateway +
service health checks pass; RabbitMQ exchanges loaded.

---

## Week 2 — Phase 3: Authentication, RBAC & Frontend Foundation

- auth-service: register/login, argon2id, JWT access (15m) + refresh rotation
  w/ reuse detection, password reset
- user-service: profiles, addresses, role_bindings
- RBAC middleware (`requireRole`/`requirePermission`) + ownership helpers
- api-gateway: JWT verify, per-route rate limits, CORS lockdown
- customer-web: design tokens, app shell, login/register, protected routes,
  API client w/ token-refresh interceptor
- Tests: auth unit (≥80%), RBAC matrix, Playwright login smoke

**Gate:** register→login→refresh E2E; wrong-role blocked; lockout works.

---

## Week 3 — Phases 4+5: Catalog, Seller & Cart/Checkout Foundation

- seller-service: onboarding, storefront, verification workflow + events
- product-service: categories/attributes, products+variants, media upload,
  `ProductCreated/Updated` events
- cart-service: guest carts, merge-on-login, wishlist, price snapshots
- order-service: synchronous order creation + status state machine (pre-saga)
- seller-dashboard: onboarding wizard + product CRUD; admin-dashboard:
  approval queue + moderation; customer-web: browse, PDP, cart, checkout UI
- Tests: seller-scoped RBAC, cart merge, price-snapshot, order totals

**Gate:** apply→approve→list→buy flow works end-to-end (sync path);
unauthorized cross-seller access denied.

---

## Week 4 — Phases 6+7: Inventory, Warehouses, Payments & Shipping

- inventory-service: warehouses, stock_levels, **atomic reservation ops**,
  adjustments, low-stock alerts, warehouse-scoped RBAC (`warehouseIds`)
- payment-service: provider adapter — **Razorpay test mode** + mock provider;
  idempotency keys; webhook signature verify; no PAN
- shipping-service: methods/rates, shipment creation, tracking, delivery events
- notification-service: in-app + email via events
- Warehouse module in admin-dashboard; customer-web: payment step
  (Razorpay checkout.js), order tracking
- Tests: **concurrent reservation → 0 oversell**; webhook replay dedupe;
  warehouse isolation

**Gate:** purchase→pay→ship→deliver loop live; 50-thread oversell test passes;
refund/void path works.

---

## Week 5 — Phases 8+9: Gateway Integration, Service Auth & Event Backbone

- Gateway: full route table + JWT on all `/v1/*`; internal service JWT
  (client-credentials) for service-to-service calls
- OpenAPI 3.1 per service + contract tests in CI
- `packages/messaging` or per-service lib: publisher confirms, consumer
  framework (manual ack, prefetch), TTL retry chains, per-queue DLX
- Outbox relay + inbox dedupe wired into **all** services
- Wire core flows: `OrderCreated→inventory/payment`, `ProductCreated→search`,
  fanout→notification/analytics; DLQ + lag metrics
- Tests: broker-kill no-loss, duplicate-delivery single-effect, poison→DLQ

**Gate:** apps work through gateway only; direct service calls rejected;
event reliability suite green.

---

## Weeks 6–7 — Phase 10: Saga, Outbox Hardening & Failure Recovery ⭐

- Checkout saga orchestrator (order-service): reserve→authorize→confirm,
  per-seller sub-order sagas, step deadlines + reaper
- Compensation: release inventory, void payment, cancel, notify — all idempotent
- Ops API (`/v1/ops/*` in analytics-service): DLQ inspect/retry/discard,
  consumer health, outbox failures, event replay
- Admin-dashboard **Event Recovery console**
- Distributed fault-injection suite (all §07.8 scenarios) + k6 flash-sale baseline

**Gate:** every failure mode compensates; admin replays DLQ event end-to-end;
**0 oversell under flash-sale load**; saga suite green. *(2 weeks — do not compress)*

---

## Week 8 — Phases 11+13: Performance & Analytics Dashboards

- Redis caching (catalog/reco/session-adjacent) + event-driven invalidation
- Rate-limit tiers; Mongo index audit; k6 suite → p95 targets (§01 NFRs)
- analytics-service: event ingest → aggregates (raw TTL 90d)
- Admin BI dashboards (GMV, orders, inventory, sellers, queue metrics);
  seller/warehouse analytics; Socket.IO realtime order updates
- Audit log viewer

**Gate:** k6 meets targets; dashboards <5s lag; role-scoped metrics enforced.

---

## Weeks 9–10 — Phase 12: AI, Semantic Search & Recommendations ⭐

- Embedding pipeline: product events → chunk → **Gemini embeddings** → vector index
- search-service: hybrid BM25+vector, RRF fusion, filters
- recommendation-service: similarity + co-purchase + popularity
- ai-assistant-service: tool registry (catalog/search/**user-scoped** order-status),
  RAG w/ citations, Gemini provider + mock provider, conversation store
- Eval harness: Recall@k, latency, tokens/cost, hallucination judge → baseline report
- customer-web: assistant chat UI, semantic search, recommendation rails
- Fraud-risk prototype: order-event scoring → review queue (descope candidate)

**Gate:** semantic > keyword baseline on eval set; assistant cites real products
only; no cross-user data leakage; eval report in docs. *(2 weeks — do not compress)*

---

## Week 11 — Phases 14+15: Security, Testing & CI/CD

- Security audit vs §10; OWASP API tests; NoSQL injection; RBAC penetration tests
- Secrets audit, dependency scan, Trivy image scan
- Playwright e2e: all 4 role journeys; distributed-fault suite (§16)
- Production Dockerfiles hardened; `deploy-staging.yml` + `deploy-prod.yml`
  (GitHub OIDC → AWS); staging auto-deploy + auto-rollback; pipeline <15min

**Gate:** pentest checklist clean; e2e+fault suites green; staging deploys
from main automatically; reports in `docs/testing/`.

---

## Week 12 — Phases 16+17: AWS Deployment, Observability & Final Docs

- IaC (CDK TS or Terraform — decide week start): VPC, Atlas, ElastiCache,
  RabbitMQ (Amazon MQ vs self-managed per load test), ECS, ALB, S3+CloudFront,
  Route53/ACM, Secrets Manager, CloudWatch
- Deploy staging → prod; backup/restore drill; DR runbook; cost report vs §12.6
- OpenTelemetry traces end-to-end; Prometheus/Grafana dashboards + alerting
- Final §21 documentation set; §24 success-criteria verification; demo

**Gate:** live on AWS prod; trace spans 4+ services; alerts fire; all §21 docs
present; every §24 criterion verified with evidence.

---

## Milestone demos

| Week | Demo |
|---|---|
| 2 | Auth + role-based access live |
| 4 | Full purchase loop (Razorpay test) |
| 7 | **Event backbone + DLQ** — messaging proven |
| 7–8 | **Saga failure recovery console** — the differentiator |
| 10 | AI assistant + semantic search live |
| 11 | Security evidence + auto-deploying CI/CD |
| 12 | Production on AWS + final walkthrough |


Total:12 weeks. If further compression is needed, the only honest lever is
scope (descope list above), not skipping gates.
