# 11 — Monorepo Structure & Local Development Architecture

## 11.1 Repository layout — **exactly per §19 of the project document**

```
nexus-commerce/
├── apps/
│   ├── customer-web/
│   ├── seller-dashboard/
│   └── admin-dashboard/
├── services/
│   ├── api-gateway/
│   ├── auth-service/
│   ├── user-service/
│   ├── seller-service/
│   ├── product-service/
│   ├── cart-service/
│   ├── inventory-service/
│   ├── order-service/
│   ├── payment-service/
│   ├── shipping-service/
│   ├── notification-service/
│   ├── search-service/
│   ├── recommendation-service/
│   ├── analytics-service/
│   └── ai-assistant-service/
├── packages/
│   ├── shared-types/
│   ├── event-contracts/
│   ├── validation/
│   ├── logger/
│   └── testing-utils/
├── infrastructure/
│   ├── docker/
│   ├── rabbitmq/
│   ├── monitoring/
│   └── aws/
├── docs/
│   ├── architecture/
│   ├── api/
│   ├── database/
│   ├── events/
│   └── deployment/
├── scripts/
├── .github/
│   └── workflows/
├── docker-compose.yml
├── package.json
└── README.md
```

Per §19: *"Refine this structure as implementation progresses."* — the tree above is
the canonical baseline. Any refinement must preserve these top-level boundaries and
be recorded here before merging.

### Placement rules for shared code (within §19 structure)

- **Cross-service HTTP/messaging helpers** → placed in `packages/shared-types` is wrong
  (types only); instead each service gets a thin internal `src/lib/` module **or** we
  add `packages/messaging` later **only if** duplication is proven — deferred decision,
  default = per-service `src/lib/messaging.ts` built on `amqplib` until a second service
  needs it, then extract (rule of three).
- **Warehouse Manager UI** → §13 allows it "through a dedicated dashboard area" inside
  an existing app; MVP ships it as a **route module inside `apps/admin-dashboard`**
  gated by `WAREHOUSE_MANAGER` role + `warehouseIds` scoping — no fourth app needed.
- **E2E/k6 tests** → `scripts/` (runner scripts) + colocated `*.spec.ts`/`*.k6.js`
  inside each app/service; no top-level `tests/` dir (keeps §19 tree exact).
- **Shared UI components** → colocated per app for now (duplication acceptable at MVP);
  extract to a package only via approved refinement.

## 11.2 Tooling

- **pnpm workspaces** (`pnpm-workspace.yaml`) — no Turborepo initially (keeps root
  config minimal per §19 which lists only `package.json`); revisit if build graph
  gets slow — refinement candidate.
- **TypeScript strict** everywhere (`strict`, `noUncheckedIndexedAccess`).
- Node 22 LTS; pnpm pinned via `packageManager` field + corepack.
- Per-service standard scripts: `dev`, `build`, `start`, `test`, `test:int`, `lint`,
  `typecheck`, `docker:build`.
- ESLint + Prettier flat configs at root; conventional commits.

## 11.3 Local development architecture

```mermaid
flowchart LR
    subgraph Host["Dev machine"]
        CW[customer-web :5173] --> GW
        GW[api-gateway :4000] --> SVC[15 services :4101–4115]
    end
    subgraph Compose["docker-compose infra profile"]
        RMQ[(rabbitmq :5672 / mgmt :15672)]
        MG[(mongo :27017 single-node rs0)]
        RD[(redis :6379)]
        PR[(prometheus :9090)]
        GF[(grafana :3001)]
    end
    SVC --> RMQ & MG & RD
```

`docker-compose.yml` profiles:
- `infra` — mongo (rs0 for transactions), redis, rabbitmq (+management + definitions
  import from `infrastructure/rabbitmq/`), prometheus, grafana
- `services` — all 15 services (shared `infrastructure/docker/Dockerfile.service`)
- `apps` — 3 frontend apps (vite dev servers)
- `all` — everything

Mongo runs as a single-node replica set `rs0` (required for transactions in dev).

### First-run experience (README contract)

```bash
corepack enable && pnpm install
cp .env.example .env
pnpm dx:up          # docker compose --profile infra up -d
pnpm db:setup       # per-service migrations/seed orchestration (scripts/)
pnpm dev            # turbo/pnpm -r run dev (all services+apps) or target one
pnpm seed           # demo users: admin/seller/customer/warehouse + catalog
```

### Environment configuration

`.env.example` at root + per-service `.env.example`; env schema validated at boot.
Never commit `.env*`. Environments: `dev` (compose), `test` (Testcontainers),
`staging`/`prod` (AWS — provisioned at project completion phase).

## 11.4 Testing infrastructure (local + CI)

- **Unit:** Vitest per package/service.
- **Integration:** Testcontainers (mongo rs, redis, rabbitmq) via `packages/testing-utils`.
- **Contract:** event fixtures in `packages/event-contracts`.
- **E2E:** Playwright scripts under each app's `e2e/` + `scripts/e2e-runner`.
- **Perf:** k6 scripts under `scripts/k6/`.
- **CI mirror:** identical commands in `.github/workflows/ci.yml`.

## 11.5 Developer workflow rules (§22)

- Trunk-based: `main` protected; short-lived `feat/*`; PR + green CI to merge.
- Conventional commits; PR = lint + typecheck + affected tests.
- Docs updated in the same PR as behavior changes.
