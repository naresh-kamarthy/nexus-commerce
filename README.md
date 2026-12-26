# NexusCommerce

Intelligent, AI-Powered, Event-Driven E-Commerce Platform — enterprise multi-vendor
marketplace built on MERN + microservices + RabbitMQ + AI/LLM + AWS.

> Architecture baseline: `docs/architecture/` (see `docs/architecture/README.md` for the
> §23 approval checklist). Follow `docs/NexusCommerce.docx` strictly.

## Stack

React 19 · TypeScript · Vite · Tailwind/MUI · Node.js · Express · MongoDB · Redis ·
RabbitMQ · Gemini AI · Docker · AWS

## Repository layout (§19 — canonical)

```
apps/          customer-web, seller-dashboard, admin-dashboard
services/      15 microservices (api-gateway … ai-assistant-service)
packages/      shared-types, event-contracts, validation, logger, testing-utils
infrastructure/ docker, rabbitmq, monitoring, aws
docs/          architecture, api, database, events, deployment
scripts/       dev & ops helpers
```

## Prerequisites

- Node.js ≥ 22, pnpm 9 (`npm i -g pnpm@9.15.0`), Docker Desktop
- `cp .env.example .env` and fill values

## Quick start (local dev)

```bash
pnpm install
pnpm dx:up            # starts mongo(rs0), redis, rabbitmq, prometheus, grafana
pnpm db:setup         # verify DB connectivity + register service DBs
pnpm dev              # runs all services + apps (or: pnpm --filter @nexus/api-gateway dev)
```

Verify:

```bash
curl localhost:4000/health/live          # api-gateway
curl localhost:4101/health/live         # auth-service
curl localhost:4104/v1/ping             # product-service via gateway path
open http://localhost:3001              # Grafana (admin/admin)
open http://localhost:15672             # RabbitMQ management (nexus/nexus_admin_pass)
```

## Common commands

| Command | Purpose |
|---|---|
| `pnpm dev` | run everything (tsx watch + vite) |
| `pnpm build` | build all packages/services/apps |
| `pnpm typecheck` / `pnpm lint` / `pnpm test` | verification |
| `pnpm dx:up` / `pnpm dx:down` | infra containers |
| `pnpm seed` | demo data (lands Phase 3+) |

## Engineering rules (doc §22)

TypeScript strict · clean architecture · database-per-service · no cross-service DB
reads · idempotent consumers · no hardcoded secrets · automated tests · no placeholder
code in completed features · docs updated with code.

## Status

Week 2 — authentication, RBAC & frontend foundation implemented (auth lockout,
refresh rotation, permission matrix, gateway edge controls, customer-web auth shell,
unit/route/gateway tests, Playwright login smoke). Week 3 catalog/seller/cart work is
in progress. See `docs/architecture/13-roadmap-and-acceptance-criteria.md`.
