# 12 — AWS Deployment Architecture

> **Stakeholder decision:** AWS deployment is executed at **project completion**
> (final phase). IaC tool choice (CDK vs Terraform) is deferred until then.
> This document is the target architecture, not a current-state description.

Implements §17 of the source document. Environment separation: `dev` (local compose),
`staging` (AWS, minimal), `prod` (AWS). Cost estimates in §12.6.

## 12.1 Topology

```mermaid
flowchart TB
    subgraph Internet
        U[Users]
    end
    subgraph AWS["AWS — VPC (staging/prod)"]
        subgraph Edge["Public subnets"]
            R53[Route53]
            CF[CloudFront distros<br/>frontends + media]
            ALB[ALB :443<br/>TLS 1.3]
            NAT[NAT Gateway]
        end
        subgraph AppPvt["Private app subnets"]
            GW[api-gateway tasks]
            S1[auth/user/seller/product/cart/inventory/order/payment/shipping/notification/search/reco/analytics/ai tasks]
        end
        subgraph DataPvt["Private data subnets"]
            EKS[(ECS cluster<br/>Fargate or EC2)]
        end
    end
    subgraph Managed["Managed services"]
        MDB[(MongoDB Atlas<br/>or AWS-hosted Mongo)]
        RED[(ElastiCache Redis)]
        MQ[(Amazon MQ RabbitMQ<br/>or self-managed on ECS)]
        S3[(S3 buckets<br/>media, frontend, logs)]
        SM[Secrets Manager]
        CW[CloudWatch]
        ECR[ECR repos]
    end

    U --> R53 --> CF --> ALB --> GW
    GW --> S1
    S1 --> EKS
    S1 --> MDB & RED & MQ & S3 & SM
    S1 --> CW
    ALB -.->|health checks| GW
    NAT --> MQ
```

## 12.2 Component decisions

| Concern | Choice | Rationale |
|---|---|---|
| Container runtime | **Docker → ECR → ECS Fargate** | Serverless containers, per-service scaling, no node patching; EC2 fallback if Fargate pricing hurts at scale |
| Frontend hosting | **S3 + CloudFront** | Static SPA; OAC for private buckets; SPA fallback via CloudFront function |
| Load balancing | **ALB** | L7 routing, path-based rules per service prefix, WAF-able |
| Database | **MongoDB Atlas (AWS region)** | Managed replica set, backups, Atlas Search + Vector Search native; avoids self-hosting Mongo |
| Cache/locks | **ElastiCache Redis** | Managed, multi-AZ option |
| Message broker | **Decision needed:** Amazon MQ (ActiveMQ/ RabbitMQ engine) vs self-managed RabbitMQ on ECS | Doc says "evaluate". Amazon MQ RabbitMQ engine is easiest; self-managed gives full topology control + cheaper at dev scale. **Recommend: dev/staging = RabbitMQ container on ECS (single node, gp3 EBS); prod = Amazon MQ or clustered RabbitMQ on ECS after load testing.** |
| Secrets | **Secrets Manager** + IAM task roles | No secrets in task defs/env plaintext |
| CI/CD | **GitHub Actions** → ECR → ECS rolling deploy | Doc §15 |
| IaC | **AWS CDK (TypeScript)** * | Same language as codebase; stacks: network, data, services, edge |
| DNS/TLS | Route53 + ACM cert on ALB/CloudFront | — |
| Observability | CloudWatch (logs/metrics/alarms) + **OpenTelemetry → Grafana Cloud or self-hosted Prometheus on ECS** | Doc wants OTel/Prometheus/Grafana; keep CloudWatch as baseline, add OTel collector → Grafana Cloud free tier first |

## 12.3 ECS service design

- One **ECS Service per microservice** (15 services) + api-gateway.
- Task def: `node:22-alpine` image from ECR, non-root user, `/health/ready` health check,
  CloudWatch Logs driver, OTel sidecar (optional per service).
- **Service discovery:** Cloud Map (namespace `nexus.local`) for internal DNS
  `product-service.nexus.local` — internal REST calls stay in-VPC.
- **Scaling:** CPU target-tracking 60% + custom RabbitMQ consumer-lag metric for
  event-heavy services (notification, analytics, search). Min 1–2 tasks/service.
- **Deployments:** rolling update, min healthy 100%, circuit breaker auto-rollback.
- **RabbitMQ on ECS (if chosen):** dedicated service, EBS gp3 50GB, single node staging /
  3-node cluster prod, definitions imported at boot, management UI behind internal ALB
  + admin auth (never public).

## 12.4 Environments

| | dev | staging | prod |
|---|---|---|---|
| Region | us-east-1 | us-east-1 | us-east-1 (+DR region later) |
| ECS | Fargate spot | Fargate | Fargate on-demand |
| Mongo | Atlas M10 shared dev cluster | M20 dedicated | M30+ HA |
| Redis | cache.t4g.micro | cache.t4g.small | cache.r7g.large |
| RMQ | single container | single ECS task | cluster or Amazon MQ |
| Frontends | CloudFront | CloudFront | CloudFront |
| Data | seeded demo | anonymized prod-like | real |

## 12.5 CI/CD pipeline (GitHub Actions)

```mermaid
flowchart LR
    PR[Pull Request] --> LINT[lint + typecheck]
    LINT --> UT[unit tests<br/>turbo affected]
    UT --> IT[integration tests<br/>Testcontainers]
    IT --> DT[build docker images]
    DT --> SCAN[Trivy scan]
    SCAN --> MERGE{merge to main}
    MERGE --> STG[deploy staging<br/>ECS rolling]
    STG --> E2E[Playwright smoke + k6 quick]
    E2E -->|manual approve| PROD[deploy prod<br/>blue/green]
    PROD --> VERIFY[health + smoke checks]
    VERIFY -->|fail| ROLLBACK[auto rollback]
```

- Workflow files: `ci.yml` (PR checks), `deploy-staging.yml`, `deploy-prod.yml` (env-protected).
- ECR repos per service (or one repo with tags — prefer per-service for scan granularity).
- Secrets via GitHub OIDC → AWS role (no long-lived AWS keys).

## 12.6 Cost estimates (monthly, rough — us-east-1, on-demand)

| Item | staging | prod (low-traffic) |
|---|---|---|
| ECS Fargate (16 svc × 0.5vCPU/1GB avg) | ~$180 | ~$700 (2 tasks × bigger for hot svc) |
| ALB + CloudFront + Route53 | ~$60 | ~$120 |
| Atlas M20/M30 | ~$120 | ~$400 |
| ElastiCache | ~$35 | ~$120 |
| RabbitMQ (ECS t3.small or MQ mq.t3.micro) | ~$30 | ~$150 |
| S3 + data transfer | ~$20 | ~$80 |
| CloudWatch + Secrets Manager | ~$30 | ~$80 |
| **Total** | **~$475/mo** | **~$1,650/mo** |

Optimizations: Fargate Spot for staging/non-critical, Atlas shared dev cluster,
CloudFront caching for catalog pages, scale-to-zero for ai-assistant off-hours (advanced).

## 12.7 Backup & DR

- Mongo: Atlas continuous backup + point-in-time restore; quarterly restore drill.
- S3: versioning + lifecycle; cross-region replication for media (prod).
- RabbitMQ: queues are transient-by-design (outbox protects intent); broker EBS snapshots daily.
- Secrets: Secrets Manager rotation for DB creds (Atlas supports).
- DR: documented restore runbook; RTO ~4h, RPO ~15min (Atlas PITR) for MVP-grade.

## 12.8 Deployment checklist (per release)

1. CI green (lint, typecheck, unit, integration, contract tests).
2. Migrations forward-only per service (expand-contract pattern).
3. Deploy order: infra deps → stateless services → gateway last.
4. Post-deploy: `/health/ready` all services, smoke suite, DLQ depth = 0 baseline.
5. Rollback: ECS previous task-def revision + feature flags for risky changes.
