# PaySplit — Tool, Sandbox, Platform & Architecture Choices (`paysplit-frontend`)

This required deliverable records and justifies every **language**, **framework**, **external sandbox**, **hosting/database platform**, and **developer tool** used to build and deploy **PaySplit** end to end across [`TN-PaySplit/paysplit-frontend`](https://github.com/TN-PaySplit/paysplit-frontend) and [`TN-PaySplit/paysplit-backend`](https://github.com/TN-PaySplit/paysplit-backend).

---

## 1. Languages

### TypeScript 5.8 (`strict: true`, `noUncheckedIndexedAccess: true`) — Frontend & BFF

- **Why chosen:** Financial UIs cannot tolerate implicit `any`, unchecked array indexing, or string/number coercion errors. Strict TypeScript catches nullable fields, missing status variants, and minor-unit (`kobo`) type mismatches at compile time before code reaches production.
- **Why over plain JavaScript / loose TypeScript:** Enables zero-cost compile-time verification against `src/lib/api/schema.d.ts` generated directly from the backend's OpenAPI 3.1 contract.

### Java 21 LTS — Backend Core & Split Engine

- **Why chosen:** Long-term support JVM offering **Virtual Threads** (`spring.threads.virtual.enabled=true`) so concurrent external HTTP calls (Paystack transfers, Dojah KYC checks, Brevo email dispatch) scale cleanly using readable imperative code without reactive WebFlux complexity, alongside exact 64-bit `long` integer arithmetic for kobo and basis-point calculations.

### SQL (PostgreSQL 16) — Financial Ledger & State

- **Why chosen:** Double-entry accounting requires strict relational ACID guarantees, pessimistic row locking (`SELECT ... FOR UPDATE`), unique idempotency constraints, and database-enforced invariants (`CHECK (amount_minor > 0)`).

---

## 2. Frameworks & Core Libraries

### Next.js 16 (App Router) + React 19 — Web App & Same-Origin BFF

- **Why chosen:** Unifies the public marketing experience (`(marketing)`), customer auth & onboarding (`(auth)`, `(onboarding)`), customer salary-splitting app (`(dashboard)`), isolated admin operations console (`(admin)`), server-side portal guard (`src/proxy.ts`), and same-origin BFF cookie proxy (`/api/proxy/*`) inside a single Vercel-native deployment.
- **Why the `/api/proxy/*` BFF pattern was chosen over direct browser-to-Koyeb calls:**
  1. Vercel (`my-paysplit.vercel.app`) and Koyeb (`paysplit-api.cloud.mistral.run`) are cross-site origins; modern browsers block cross-site cookies, while storing JWTs in `localStorage` exposes financial sessions to XSS.
  2. Our Next.js Route Handlers store tokens exclusively in same-origin `HttpOnly; Secure; SameSite=Lax` cookies with strict portal isolation (`ps_session`/`ps_refresh` for Customers vs. `ps_admin_session`/`ps_admin_refresh` for Admins).
  3. The BFF handles transparent token refresh on `401`, enforces 45-second upstream timeouts (`maxDuration = 60`), retries transient `GET` failures once during Koyeb cold starts, and normalizes `502`/`503`/`504` gateway responses into structured RFC 9457 `BACKEND_WAKEUP` `ProblemDetail` payloads.

### Tailwind CSS v4 + Radix UI / `shadcn/ui` + Lucide + Sileo

- **Why chosen:** Tailwind v4's CSS-first `@theme` directive maps design tokens directly from the PaySplit Figma file (`lvhOGOmnrBQYJDRNdbIP9D`) with zero runtime CSS-in-JS bundle cost. Radix UI / `shadcn/ui` primitives provide accessible modal dialogs, keyboard navigation, and ARIA wiring for WCAG 2.2 AA compliance, paired with custom pure-SVG financial charts (avoiding heavy charting libraries), `ResponsiveDataView` (desktop table -> mobile card adaptation), and Sileo notifications + inline `<ErrorBanner>` alerts.

### TanStack Query v5 + React Hook Form + Zod v4

- **Why chosen:** TanStack Query manages server-state caching, optimistic/deterministic invalidation across balances, wallets, beneficiaries, split rules, and transaction tables, and cold-start retry behavior. React Hook Form + Zod enforce client-side schema validation and exact Naira-to-kobo integer conversion (`parseNairaInputToKobo`) without floating-point drift.

### Spring Boot 4.2.0 + Spring Security 7 + Flyway + ShedLock + Caffeine + Bucket4j + OpenPDF `3.0.7` (Backend)

- **Why chosen:** Spring Boot 4.2.0 brings modularized starters, Spring Framework 7, native Jackson 3 (`tools.jackson.*`), and built-in RFC 9457 `ProblemDetail` support. Flyway (`V1`–`V7`, `ddl-auto: validate`) guarantees repeatable schema migrations. **ShedLock (JDBC)**, **Caffeine**, **Bucket4j**, and **OpenPDF** were specifically chosen over Redis and headless Chromium to keep memory well inside Koyeb's 512 MB free-tier limit without extra paid infrastructure.

---

## 3. External Sandboxes & Integrations

All third-party integrations sit behind vendor-agnostic Hexagonal ports (`PaymentProvider`, `VerificationProvider`, `EmailProvider`) in `paysplit-backend` so core financial logic never depends directly on vendor SDKs.

- **Paystack (Test Mode Sandbox):** Chosen because PaySplit's core Nigerian salary-splitting flow requires Dedicated Virtual Accounts (DVA) for salary inflow, Nigerian bank list & 10-digit NUBAN account-name resolution, idempotent outward bank transfers (`SPLIT_PAYOUT_HOLD` -> `SETTLED`/`REVERSED`), and HMAC-SHA512 signed webhook ingestion (`webhook_events`).
- **Dojah (Sandbox):** Chosen for Nigerian identity verification (`BVN` and `NIN`) and selfie/liveness checks via `RegionRouter`, paired with SHA-256 deduplication, masked PII storage (`MaskingUtils`), built-in one-click sandbox test credentials on `/onboarding/kyc`, and an International Passport/Driver's License fallback routed to Admin compliance review.
- **Brevo (Free Tier HTTPS Transactional Email) + Resend Fallback:** Cloud free tiers block raw SMTP ports, and Resend's unverified-domain sandbox only delivers to the account owner's email address. Brevo's `/v3/smtp/email` HTTPS REST API (300 free emails/day) lets a verified sender address deliver real branded OTP, password-reset, payday-reminder, and split-summary emails to **any reviewer's inbox** without purchasing a custom domain, while Resend remains supported behind `RoutingEmailProvider`.

---

## 4. Hosting & Database Platforms (Free Tier)

- **Vercel Free Tier (`https://my-paysplit.vercel.app`):** Chosen for zero-cost global CDN delivery, native Next.js 16 App Router & `src/proxy.ts` support, automatic PR preview deployments, and serverless BFF Route Handlers.
- **Koyeb Free Tier (`https://paysplit-api.cloud.mistral.run`):** Chosen to host the Dockerized Spring Boot 4.2.0 backend for free with custom domain TLS and `/actuator/health/liveness` probes. Our multi-stage `Dockerfile` uses Spring Boot's extracted JAR layout (`jarmode=tools`), `SerialGC`, Tiered compilation level 1, bounded Hibernate query plan caches, and `-Xms32m -Xmx128m -XX:MaxMetaspaceSize=150m` so steady-state RSS stays comfortably below the 512 MB container ceiling.
- **Supabase Free Tier (PostgreSQL 16 via Supavisor IPv4 Session Pooler `:5432`):** Chosen for managed PostgreSQL 16 persistence. We connect strictly via **Session Pooler (`:5432`)** rather than direct DB hosts (IPv6-only, incompatible with IPv4 container egress) or Transaction Pooler (`:6543`, incompatible with Flyway session locks and Hibernate prepared statements).

---

## 5. Developer, Design, Contract & Testing Tools

- **`springdoc-openapi` 3.2.1 + `openapi-typescript`:** Generates `src/lib/api/schema.d.ts` directly from `/v3/api-docs` (`pnpm api:types`), guaranteeing end-to-end API contract sync.
- **Figma + Composio MCP:** Used to inspect frames, typography, spacing, and tokens directly from the PaySplit Figma file (`lvhOGOmnrBQYJDRNdbIP9D`) documented in [`docs/design-system.md`](design-system.md).
- **Vitest + React Testing Library + Playwright + `@axe-core/playwright`:** Verifies unit kobo math, Zod validation, RFC 9457 error parsing, full customer & admin E2E journeys, and automated WCAG 2.2 AA accessibility compliance at desktop (`1440px`) and mobile (`390px`).
- **`pnpm` 9 + ESLint 9 + Prettier + Maven Wrapper (`./mvnw`) + Checkstyle + Testcontainers + WireMock:** Enforces fast deterministic builds, strict lint/formatting hygiene, real PostgreSQL 16 container integration tests, and reproducible sandbox HTTP/webhook simulation.

See [`TN-PaySplit/paysplit-backend/docs/TOOL_CHOICES.md`](https://github.com/TN-PaySplit/paysplit-backend/blob/main/docs/TOOL_CHOICES.md) and [`TN-PaySplit/paysplit-backend/docs/adr/`](https://github.com/TN-PaySplit/paysplit-backend/tree/main/docs/adr) for the companion backend Architecture Decision Records.
