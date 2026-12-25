# 14 — Trade-offs, Risks & Architectural Decisions

Full rationale for the ADRs summarized in `03-high-level-architecture.md` §3.6,
plus risk register and cost notes. (Numbered 14 to match doc file ordering.)

## 14.1 Key trade-offs

| Decision | Chosen | Rejected | Why |
|---|---|---|---|
| Inter-service sync | REST + internal JWT | gRPC | Doc mandates REST/OpenAPI; simpler debugging, browser-compatible patterns |
| Event delivery guarantee | Outbox + at-least-once + inbox dedupe | Exactly-once claims, Kafka | RabbitMQ mandated; inbox gives exactly-once *effect* without broker complexity |
| Saga style | Orchestrated (order-service) + event steps | Pure choreography | Single authority for compensation order, timeouts, customer status; choreography scatters it |
| Search | Mongo Atlas Search keyword → +vector later | Dedicated ES/OpenSearch | One less cluster; Atlas Search covers MVP; vector upgrade path native |
| Broker hosting | RabbitMQ container (staging) → Amazon MQ/clustered (prod) | Kafka | Doc mandates RabbitMQ semantics (DLX, TTL, confirms) |
| Monorepo tooling | pnpm + Turborepo | Nx, Lerna | Lighter; sufficient task caching; Nx is heavier than needed |
| Frontend apps | 4 apps + shared `ui` package | Module federation micro-frontends | Doc asks for 3 apps; MF adds runtime complexity without clear benefit at this scale |
| IaC | AWS CDK (TS) | Terraform | Same language; strong typing; Terraform acceptable alternative — **decision pending your preference** |
| Reviews/support/coupons placement | Inside product/order/user services initially | Separate microservices | Doc lists 15 services; premature extraction adds ops cost — extract when module outgrows host |

## 14.2 Risk register

| # | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| R1 | Scope: 15 services × features is very large for one project | High | High | Strict MVP/advanced split (§01); thin services first; phased roadmap with acceptance gates |
| R2 | Distributed saga bugs in production-like load | Medium | High | Fault-injection test suite (§07.8) before feature breadth; chaos drills in Phase 14 |
| R3 | RabbitMQ operational burden (DLQs, quorum queues) | Medium | Medium | Definitions-as-code, management UI, ops console, runbooks |
| R4 | LLM cost/latency/hallucination | Medium | Medium | Provider abstraction + mock, caching, eval gates, budget breaker (§09) |
| R5 | Mongo transaction throughput on hot paths (checkout) | Medium | Medium | Minimize txn scope (order+outbox only); inventory uses atomic single-doc ops |
| R6 | AWS cost overrun | Medium | Low | Estimates §12.6; staging on Spot; monthly review |
| R7 | Team skill gaps (saga, RabbitMQ, k6) | Medium | Medium | This architecture doc + phased learning; reference impl of saga early (Phase 8–10 order) |
| R8 | Event schema drift between services | Medium | High | `event-contracts` single source + contract tests in CI |
| R9 | Secret leakage | Low | High | Secrets Manager, gitleaks in CI, no PAN storage |
| R10 | Testcontainers flakiness in CI | Medium | Low | Pinned images, retry policy, service-container fallback |

## 14.3 Cost notes

- Infra cost estimates: `12-aws-deployment.md` §12.6 (~$475 staging / ~$1,650 prod monthly baseline).
- AI cost: depends on provider; eval harness tracks tokens → enforce monthly budget alert
  (start ~$50/mo cap for dev/staging, model = mini-tier for dev).
- Biggest variable: LLM provider choice & message volume — revisit at Phase 12.

## 14.4 Stakeholder decisions (resolved)

1. **IaC tool:** *Deferred* — AWS deployment happens at project completion; IaC
   choice (CDK vs Terraform) made when Phase 16 begins.
2. **LLM provider:** **Google Gemini** — primary provider for ai-assistant-service
   (`@google/genai` SDK); `LLMProvider` interface retained for fallback adapters.
3. **Payment provider:** **Razorpay test mode** — payment-service implements a
   Razorpay adapter (orders/payments/refunds APIs, webhook signature verification);
   a mock provider remains for dev/CI. No PAN touches our servers (Razorpay
   checkout/hosted fields or tokenized methods only).
4. **RabbitMQ prod hosting:** deferred to Phase 16 load-test outcome (Amazon MQ vs
   self-managed cluster — see `12-aws-deployment.md` §12.2).
5. **Warehouse Manager UI:** route module inside `apps/admin-dashboard` with
   warehouse-scoped RBAC (§13 permits a dedicated area; §19 fixes 3 apps).
6. **AWS deployment timing:** executed at project completion (final phase), not
   earlier — staging/prod environments provisioned then.
