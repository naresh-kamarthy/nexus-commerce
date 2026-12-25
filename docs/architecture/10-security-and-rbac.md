# 10 — Security & RBAC Architecture

Implements §15 of the source document.

## 10.1 Authentication

| Concern | Design |
|---|---|
| Passwords | **argon2id** hashing (memory 64MB, t=3, p=4); policy: ≥10 chars, breach-list check optional |
| Access token | JWT, RS256 (asymmetric — gateway verifies via public key, services can too); TTL 15 min; claims: `sub`, `roles[]`, `warehouseIds[]`, `sellerIds[]`, `tokenVersion` |
| Refresh token | Opaque random 256-bit, stored **hashed** (SHA-256) in `auth_db.refresh_tokens`; rotation on every use; family tracking → reuse = revoke whole family |
| Sessions | Redis `nc:sess:rt:{family}` for fast revocation checks |
| MFA | TOTP optional for Admin/Seller roles (advanced phase) |
| Service auth | Internal calls carry short-lived **service JWT** (client-credentials style, signed by internal CA key in Secrets Manager) + `X-Internal-Call` header; gateway-issued user JWTs also accepted for user-context calls |

### Token flow

```
login → { accessToken(15m), refreshToken }
refresh → rotate: old RT invalidated, new pair issued (reuse detection revokes family)
logout → revoke family
password change → tokenVersion++ → all access tokens die at next verify (version claim checked against auth_db cache in Redis)
```

## 10.2 RBAC model

**Roles** (user-service `role_bindings`):
`CUSTOMER`, `SELLER`, `ADMIN`, `WAREHOUSE_MANAGER`. Super Admin = `ADMIN` +
`permissions` flags (`platform.config`, `commissions.override`, `roles.grant`,
`events.replay.any`) — **not a fifth role** (§4.3 source doc).

**Permission format:** `resource.action` e.g. `products.write`, `orders.read.own`,
`inventory.adjust`, `ops.dlq.retry`, `sellers.approve`, `warehouses.manage.assigned`.

**Authorization layers:**

1. **API Gateway:** coarse check — route → required role/permission; rejects early.
2. **Service middleware:** fine check — `requirePermission('inventory.adjust')`.
3. **Resource-level:** ownership checks in handlers —
   - customer: `order.customerId === jwt.sub` for reads/cancels
   - seller: `product.sellerId ∈ jwt.sellerIds`, `order.sellerId ∈ jwt.sellerIds`
   - warehouse: `warehouseId ∈ jwt.warehouseIds` on **every** inventory/warehouse endpoint
   - admin: permission flags
4. **DB-level (defense in depth):** warehouse-scoped queries always filter by
   `warehouseId ∈ allowed` — never trust client-supplied warehouse alone.

### Permission matrix (core)

| Capability | Customer | Seller | Warehouse Mgr | Admin |
|---|---|---|---|---|
| catalog read | ✓ | ✓ | ✓ | ✓ |
| cart/checkout own | ✓ | — | — | — |
| manage own products | — | ✓ | — | ✓ |
| view own orders | ✓ | ✓ (store orders) | — | ✓ |
| adjust stock assigned WH | — | limited* | ✓ | ✓ |
| approve sellers/products | — | — | — | ✓ |
| DLQ retry/replay | — | — | — | ✓ |
| commission config | — | view own | — | ✓ |

\* Sellers may request stock transfers; warehouse manager executes within scope.

## 10.3 Transport & edge security

- **TLS everywhere** — ALB HTTPS → services (service mesh mTLS optional later; internal
  VPC + security groups MVP).
- **CORS** — explicit origins per app; credentials mode strict.
- **Security headers** — helmet defaults + CSP on frontends.
- **Rate limiting** — gateway token bucket per IP+user (Redis); stricter on
  `/auth/*`, `/checkout`, `/ai/*` (cost control).
- **Input validation** — Zod on every boundary (gateway passes through; services re-validate).
- **Sanitization** — strip HTML in user content (reviews, support msgs); parameterized
  queries via Mongoose (no raw string queries).
- **File uploads** — presigned S3 URLs, type/size whitelist, virus-scan hook (advanced),
  served via CloudFront with content-disposition.

## 10.4 Secrets & data protection

- No secrets in code/env files — **AWS Secrets Manager** in cloud; `.env.local`
  (gitignored) + Docker secrets locally; `packages/config` validates env schema at boot.
- Encryption in transit: TLS (above). At rest: Atlas encryption + EBS/volume defaults.
- **No PAN storage** — payment-service stores Razorpay order/payment IDs and
  provider tokens only; card data never touches our servers (Razorpay hosted
  checkout / tokenized methods; adapter isolates this).
- PII minimization in logs — `packages/logger` redacts emails (partial), tokens,
  addresses, payment refs. Log retention: CloudWatch 30d hot → S3 archive.
- Audit logging — `AuditLogged` events for privileged actions (role grants, refunds,
  DLQ replays, config changes) → analytics + immutable-ish audit collection.

## 10.5 Threat model highlights (STRIDE-lite)

| Threat | Mitigation |
|---|---|
| Credential stuffing | rate limit + argon2 + optional CAPTCHA (advanced) |
| JWT theft | short TTL, rotation, revocation, RS256 |
| IDOR (order/user access) | resource-level ownership checks everywhere |
| Oversell/race | atomic stock ops + reservations + locks |
| Double charge | idempotency keys + provider event dedupe |
| Poison message / event abuse | schema validation, inbox dedupe, DLQ isolation |
| Prompt injection (AI) | tool-output isolation, no instruction-following from data, scoped APIs |
| Dependency CVEs | Dependabot/Renovate + `npm audit` in CI + Trivy image scan |
| Insider/admin abuse | RBAC + audit log + dual-control for super-admin flags (advanced) |

## 10.6 Security testing (§16)

- OWASP API Top-10 checks in integration tests (auth bypass, mass assignment —
  Zod strict objects, injection — NoSQL operator injection tests).
- k6 abuse scenarios: credential stuffing rate, coupon brute force (advanced).
- Annual-ish pentest checklist maintained in `docs/security/` (Phase 14+).
