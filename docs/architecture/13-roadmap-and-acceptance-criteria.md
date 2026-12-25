# 13 — Development Roadmap & Acceptance Criteria

Maps the 17 phases from §20 of the source document into executable increments.
**Rule (§22): build incrementally; each phase ships working features + tests +
acceptance criteria. No phase starts before the previous gate passes.**

Gate legend: ✅ required to proceed · 👤 manual review/approval checkpoint

---

## Phase 1 — Business requirements & architecture ✅ 👤
- **Deliverables:** this `docs/architecture/` package (01–14), PRD, SRS, HLD.
- **Acceptance:** architecture approved by stakeholder; MVP/advanced split agreed;
  all §23 first-task items covered.
- **Status:** complete pending your approval.

## Phase 2 — Monorepo, tooling & dev environment
- Scaffold pnpm workspace + Turborepo; TS strict base configs; ESLint/Prettier;
  docker-compose infra profile (mongo rs, redis, rabbitmq+defs, prometheus, grafana);
  `packages/{shared-types,event-contracts,validation,logger,testing-utils}` skeletons;
  CI workflow `ci.yml` (lint/typecheck/unit).
- **Acceptance:** `pnpm install && pnpm dx:up && pnpm test` green on clean clone;
  hello-world service + gateway proxy working; RabbitMQ definitions load.

## Phase 3 — Authentication, RBAC & frontend foundation
- auth-service (register/login/refresh rotation/JWT), user-service profiles,
  RBAC middleware + permission matrix, gateway auth pipeline;
  `apps/customer-web` shell: design tokens, routing, login/register pages, protected routes.
- **Acceptance:** E2E: register→login→access protected route; refresh rotation works;
  role guards block wrong-role access; unit tests ≥80% on auth logic.

## Phase 4 — Customer, seller & product management
- seller-service onboarding + admin approval flow; product-service catalog CRUD,
  categories/attributes, media upload (S3 presigned or localstack);
  seller-dashboard app (storefront, product mgmt); admin-dashboard (seller approval, product moderation).
- **Acceptance:** seller applies→admin approves→creates product→visible in catalog;
  RBAC enforced; audit events emitted.

## Phase 5 — Cart, wishlist & checkout foundation
- cart-service (cart/wishlist, guest merge, price snapshots);
  customer-web: PDP, cart page, checkout UI (address, order summary);
  order-service: order creation **without** saga yet (single-service flow) to establish API.
- **Acceptance:** add→cart→checkout→order persisted; price snapshot honored; tests pass.

## Phase 6 — Inventory & warehouse management
- inventory-service: warehouses, stock_levels, atomic reservation ops, adjustments;
  warehouse-dashboard app; low-stock alerts; Redis lock helper.
- **Acceptance:** concurrent reservation test → no oversell; warehouse scoping verified;
  adjustment audit trail.

## Phase 7 — Orders, payments & shipping
- payment-service (mock provider adapter + idempotency); shipping-service
  (methods, manual shipment creation, tracking stub);
  order status state machine; order history/tracking UI; notifications (in-app + email stub).
- **Acceptance:** full purchase→ship→deliver loop works synchronously; refund void path;
  no PAN anywhere.

## Phase 8 — Microservices integration & API Gateway
- All services behind gateway with versioned routes; internal service JWT;
  OpenAPI docs per service; contract tests on all REST APIs.
- **Acceptance:** gateway routes all apps correctly; service-to-service auth enforced;
  OpenAPI generated; contract tests in CI.

## Phase 9 — RabbitMQ & event-driven communication
- `packages/messaging` (publisher confirms, consumer framework, retry chains);
  outbox relay + inbox dedupe wired into every service;
  wire `OrderCreated→inventory/payment` events; notification fanout.
- **Acceptance:** kill broker mid-publish → no lost events (outbox); duplicate delivery
  → single effect (inbox); DLQ captures poison message; metrics visible.

## Phase 10 — Saga, Outbox hardening & failure recovery
- Checkout saga orchestration (reserve→authorize→confirm) + compensation;
  saga reaper; ops API + admin Event Recovery console (DLQ inspect/retry/replay);
  reconciliation jobs.
- **Acceptance:** all §07.8 saga tests pass incl. payment timeout, partial multi-seller
  failure, duplicate webhook; admin can replay a DLQ'd event end-to-end.

## Phase 11 — Redis & performance optimization
- Cache catalog/wishlist/recommendations; rate limiting everywhere;
  index review; k6 baseline suite; p95 targets met (§01 NFRs).
- **Acceptance:** k6 report meets targets; cache hit ratio >80% on catalog; no
  regression in correctness tests.

## Phase 12 — AI, semantic search & recommendations
- Embedding pipeline + Atlas Vector Search (or local vector idx in dev);
  semantic search endpoint; ai-assistant-service (orchestrator, tools, RAG,
  mock LLM default); recommendation-service v1; eval harness.
- **Acceptance:** semantic queries return relevant products (eval Recall@10 ≥ baseline);
  assistant answers product questions with citations; order-status lookup user-scoped;
  eval report generated.

## Phase 13 — Analytics & operations dashboards
- analytics-service projections; admin BI dashboards (GMV, orders, inventory,
  seller performance, queue metrics); real-time order updates via Socket.IO.
- **Acceptance:** dashboards render live data; Socket.IO order status updates work;
  warehouse/seller analytics scoped correctly.

## Phase 14 — Security & comprehensive testing
- Full §10 checklist audit; OWASP API tests; secrets audit; k6 abuse scenarios;
  Playwright e2e suite for all 4 roles; distributed-fault suite (§16).
- **Acceptance:** pentest checklist clean; e2e suite green; fault-injection suite green;
  test reports archived in `docs/testing/`.

## Phase 15 — Docker & GitHub Actions CI/CD
- Production Dockerfiles (multi-stage, non-root); compose prod-parity file;
  full CI pipeline (§12.5); staging deploy automation.
- **Acceptance:** one-click staging deploy from main; rollback verified;
  images scanned clean (Trivy); pipeline <15min.

## Phase 16 — AWS deployment *(executed at project completion per stakeholder)*
- IaC stacks (CDK or Terraform — decided at phase start); deploy staging→prod;
  Atlas + ElastiCache + RabbitMQ hosting live; Route53/ACM/CloudFront.
- **Acceptance:** all apps live on AWS staging; prod deploy approved & done;
  HTTPS everywhere; secrets in Secrets Manager; cost report matches §12.6 ±30%.

## Phase 17 — Observability, optimization & final docs
- OpenTelemetry traces end-to-end; Prometheus+Grafana (or CloudWatch+Grafana Cloud);
  alerting rules; perf tuning; complete documentation set (§21);
  final demo + architecture walkthrough.
- **Acceptance:** trace a checkout request across 4 services in Grafana;
  alerts fire on induced failure; all §21 docs present; §24 success criteria verified.

---

## Dependency notes

- Phase 9 (events) **must precede** Phase 10 saga hardening but Phase 5–7 build the
  synchronous baseline first — deliberate: working software before distribution.
- Phase 12 AI is independent — can start in parallel after Phase 8 if capacity allows.
- Phase 16 requires Phase 15; Phase 17 wraps everything.

## Estimated sequencing

Phases are sequential gates; within a phase, backend↔frontend can parallelize.
This is a multi-month program for a small team — the MVP (through Phase 10 +
basic 11/13/14) is the demonstrable "transactable marketplace" milestone.
