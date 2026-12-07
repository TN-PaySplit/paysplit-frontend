# PaySplit Frontend (`TN-PaySplit/paysplit-frontend`)

Production-grade **Next.js 16 + React 19 + TypeScript** web application for **PaySplit** — a personal-finance fintech platform that automatically splits incoming salary deposits across internal savings wallets and external bank beneficiaries according to user-defined priority rules, backed by an immutable double-entry ledger.

This repository delivers the public marketing site, Customer onboarding & KYC flow, Customer salary-splitting dashboard, same-origin Backend-for-Frontend (BFF) cookie proxy, and isolated Admin operations console. It integrates directly with [`TN-PaySplit/paysplit-backend`](https://github.com/TN-PaySplit/paysplit-backend).

---

## Submission Deliverables & Live Links

| Deliverable Criterion                       | Resource / Link                                                                                                                                                |
| :------------------------------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Live Web App (Free Host — Vercel)**       | [https://my-paysplit.vercel.app](https://my-paysplit.vercel.app)                                                                                               |
| **Live Admin Console (Free Host — Vercel)** | [https://my-paysplit.vercel.app/admin/login](https://my-paysplit.vercel.app/admin/login)                                                                       |
| **Live Backend API (Free Host — Koyeb)**    | [https://paysplit-api.cloud.mistral.run](https://paysplit-api.cloud.mistral.run) ([Health Check](https://paysplit-api.cloud.mistral.run/api/v1/system/health)) |
| **Live OpenAPI 3.1 / Swagger UI**           | [https://paysplit-api.cloud.mistral.run/swagger-ui.html](https://paysplit-api.cloud.mistral.run/swagger-ui.html)                                               |
| **Public Frontend Repository**              | [`https://github.com/TN-PaySplit/paysplit-frontend`](https://github.com/TN-PaySplit/paysplit-frontend)                                                         |
| **Public Backend Repository**               | [`https://github.com/TN-PaySplit/paysplit-backend`](https://github.com/TN-PaySplit/paysplit-backend)                                                           |
| **Overview of Approach**                    | [Overview of Approach & Architecture](#overview-of-approach--architecture)                                                                                     |
| **Setup & How to Run**                      | [Local Setup & How to Run](#local-setup--how-to-run)                                                                                                           |
| **Tool-Choice Writeup (Required)**          | [Tool-Choice Writeup](#tool-choice-writeup-languages-frameworks-sandboxes-platforms--tools) & [`docs/TOOL_CHOICES.md`](docs/TOOL_CHOICES.md)                   |
| **Design System & Accessibility Spec**      | [`docs/design-system.md`](docs/design-system.md)                                                                                                               |

### Live Reviewer Demo Credentials (Admin Console)

- **Admin Console URL:** [https://my-paysplit.vercel.app/admin/login](https://my-paysplit.vercel.app/admin/login)
- **Email:** `reviewer@paysplit.ng`
- **Password:** `PaySplitReview2026!`
- **Note:** Dedicated sandbox reviewer account — please do not change this password so other reviewers can test.

> **Note on Free-Tier Cold Starts:** The backend runs on Koyeb's free tier (512 MB RAM), which sleeps after idle periods. The very first request after inactivity may take **30–45 seconds** while the JVM container wakes up. The Next.js BFF (`/api/proxy/*`) automatically extends upstream timeouts (`45s`), retries transient `GET` wake-up failures once, and displays a clear non-destructive wake-up banner instead of raw gateway errors.

---

## Overview of Approach & Architecture

PaySplit was engineered end-to-end around four core principles: **zero-token-exposure security**, **integer-exact financial accounting**, **strict frontend-backend contract safety**, and **accessible Figma fidelity**.

```text
┌──────────────────────────────────────────────────┐
│          Browser (Customer & Admin UI)           │
└────────────────────────┬─────────────────────────┘
                         │ Same-Origin HTTPS
                         │ HttpOnly Session Cookies
                         ▼
┌──────────────────────────────────────────────────┐
│       Next.js 16 Guard & BFF (Vercel Free)       │
│       src/proxy.ts  •  /api/proxy/[...path]      │
└────────────────────────┬─────────────────────────┘
                         │ Bearer JWT +
                         │ Idempotency-Key
                         ▼
┌──────────────────────────────────────────────────┐
│     Spring Boot 4.2 Modular Monolith (Koyeb)     │
│    Auth • KYC • Split Engine • Ledger • Admin    │
└───────────┬──────────────────────────┬───────────┘
            │                          │
  SELECT FOR UPDATE              Hexagonal Ports
 Double-Entry Ledger             & Signed Webhooks
            │                          │
            ▼                          ▼
┌───────────────────────┐  ┌───────────────────────┐
│     PostgreSQL 16     │  │  External Sandboxes   │
│  Supabase Pool :5432  │  │ Paystack•Dojah•Brevo  │
└───────────────────────┘  └───────────────────────┘
```

### 1. Same-Origin BFF Auth & Portal Isolation

- **Why a BFF Proxy:** Vercel (`my-paysplit.vercel.app`) and Koyeb (`paysplit-api.cloud.mistral.run`) live on separate domains. Storing raw JWTs in `localStorage` exposes financial sessions to XSS, while cross-site third-party cookies are blocked by modern browsers.
- **How It Works:** All authenticated browser requests target same-origin Next.js Route Handlers under `/api/proxy/*`. The BFF translates `HttpOnly; Secure; SameSite=Lax` cookies into upstream `Authorization: Bearer` headers, transparently refreshes expired 15-minute access tokens on `401`, and enforces zero secrets in `NEXT_PUBLIC_*` variables.
- **Strict Customer vs. Admin Separation:** Customer sessions (`ps_session` / `ps_refresh`) and Admin sessions (`ps_admin_session` / `ps_admin_refresh`) use isolated cookies, separate route groups (`(dashboard)` vs. `(admin)`), server-side navigation guards in [`src/proxy.ts`](src/proxy.ts), and backend RBAC (`ROLE_CUSTOMER` vs. `ROLE_ADMIN`).

### 2. Integer Minor-Unit Money Math & Priority Split Execution

- **Zero Floating-Point Drift:** Every monetary value across forms, API payloads, and UI formatters is represented in integer minor units (`kobo`, where `₦1.00 = 100 kobo`), and percentage rules use integer basis points (`10,000 bps = 100.00%`) with deterministic floor rounding against the confirmed salary deposit.
- **Priority Rules (`1`–`10`) & Clear Destination Semantics:** Users configure fixed-amount or percentage split rules across **Internal Savings Wallets** (instant ledger allocation) and **External Bank Beneficiaries** (NUBAN-verified Paystack bank transfers), ordered from Priority `1` (highest) to `10` (lowest). Any unallocated remainder stays safely in the user's Available Salary balance.
- **Idempotent Financial Actions:** High-impact mutations — manual **Run Now** split execution, **Move Wallet Funds to Salary**, and **Admin Test Pay-In** — attach cryptographically generated `Idempotency-Key` headers so network retries or double-clicks never duplicate money movements.

### 3. Compile-Time Contract Safety & Cold-Start Resilience

- **OpenAPI Single Source of Truth:** Frontend DTO types (`src/lib/api/schema.d.ts`) are generated directly from the backend's OpenAPI 3.1 specification (`/v3/api-docs`) via `openapi-typescript`, paired with `strict: true` and `noUncheckedIndexedAccess: true` (zero `any`).
- **RFC 9457 Error Handling:** Upstream validation, domain, rate-limit, and Koyeb cold-start errors are parsed as structured RFC 9457 `ProblemDetail` payloads (`ApiError`) and rendered via accessible inline `<ErrorBanner>` alerts and Sileo toast notifications.

### 4. Design System Fidelity, Complete Financial States & WCAG 2.2 AA

- **Figma Parity + Accessible Contrast:** Tailwind CSS v4 `@theme` tokens in `src/app/globals.css` map directly from the PaySplit Figma file (`lvhOGOmnrBQYJDRNdbIP9D`), pairing brand accents (`#33A7F5`) with WCAG 2.2 AA compliant primary CTA/text pairings (`#1F6493`, `6.36:1` contrast) and `.tabular-money` numeric alignment.
- **5 Complete UI States & Responsive Tables:** Every screen implements `default`, `empty`, `loading`, `error`, and `success` states, clearly distinguishes _expected payday dates_ from _confirmed salary receipts_, and adapts desktop financial tables (`1440px`) into compact mobile card lists (`390px`) via `ResponsiveDataView`.

---

## Implemented Routes

- **Public Marketing, Legal & Customer Auth:** `/`, `/terms`, `/privacy`, `/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password`
- **Customer Onboarding & KYC:** `/onboarding/profile`, `/onboarding/kyc` (Nigeria BVN/NIN via Dojah Sandbox + International Passport/Driver's License), `/onboarding/liveness`
- **Customer Portal:** `/dashboard`, `/wallets`, `/wallets/[id]`, `/beneficiaries`, `/beneficiaries/[id]`, `/split-rules`, `/split-history`, `/transactions` (CSV/PDF statement & PDF receipt export), `/settings`
- **Isolated Admin Operations Console:** `/admin/login`, `/admin/forgot-password`, `/admin/reset-password`, `/admin`, `/admin/users`, `/admin/users/[id]`, `/admin/transactions`, `/admin/pay-in` (Test Pay-In simulator), `/admin/settings`

---

## Local Setup & How to Run

### Prerequisites

- **Node.js** `>= 20.9.0`
- **pnpm** `9.x` (`corepack enable`)
- **Running Backend API:** Either run [`paysplit-backend`](https://github.com/TN-PaySplit/paysplit-backend) locally on `http://localhost:8080` (recommended for full local development) or point `BACKEND_API_URL` to `https://paysplit-api.cloud.mistral.run`.

### Environment Variables (`.env.local`)

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

| Variable              | Scope                  | Default                             | Purpose                                                                |
| :-------------------- | :--------------------- | :---------------------------------- | :--------------------------------------------------------------------- |
| `BACKEND_API_URL`     | Server-only (BFF)      | `http://localhost:8080`             | Upstream Spring Boot API origin consumed exclusively by `/api/proxy/*` |
| `NEXT_PUBLIC_APP_URL` | Client-safe            | `http://localhost:3000`             | Public frontend base URL (never store secrets in `NEXT_PUBLIC_*`)      |
| `OPENAPI_URL`         | CLI-only (`api:types`) | `http://localhost:8080/v3/api-docs` | OpenAPI 3.1 JSON endpoint used to regenerate `src/lib/api/schema.d.ts` |

### Step-by-Step Startup

1. **Clone and install dependencies:**
   ```bash
   git clone https://github.com/TN-PaySplit/paysplit-frontend.git
   cd paysplit-frontend
   pnpm install
   ```
2. **Configure `.env.local`:**
   ```bash
   cp .env.example .env.local
   ```
3. **Start the development server (Turbopack on `http://localhost:3000`):**
   ```bash
   pnpm dev
   ```
4. **(Optional) Build and run the production bundle locally:**
   ```bash
   pnpm build && pnpm start
   ```
5. **(Optional) Sync TypeScript types against a running backend:**
   ```bash
   pnpm api:types
   ```

### Reviewer End-to-End Walkthrough & Sandbox Test Data

1. **Register & Verify Email (`/register` -> `/verify-email`):** Sign up with a real email address to receive the 6-digit OTP via Brevo transactional email.
2. **Complete Profile & Sandbox KYC (`/onboarding/profile` -> `/onboarding/kyc` -> `/onboarding/liveness`):**
   - On `/onboarding/kyc`, click one of the built-in **Dojah Sandbox** test credentials (`BVN: 22222222222` or `NIN: 70123456789`) to auto-fill and test Nigeria identity verification, then complete the liveness check to provision your dedicated virtual salary account.
3. **Create Destinations (`/wallets` & `/beneficiaries`):**
   - Create internal savings wallets (e.g., _Emergency Savings_ with a target amount) and external Nigerian bank beneficiaries (resolved via Paystack NUBAN lookup).
4. **Define Priority Split Rules (`/split-rules`):**
   - Add percentage and fixed-amount rules ordered by priority `1`–`10` (for example, on a `₦600,000` salary: `10%` to investments, `₦100,000` to Mother, `₦50,000` to Brother, and `₦200,000` to Savings).
5. **Simulate Salary Inflow & Automatic Split (`/admin/pay-in` or `/split-rules`):**
   - Log in at [`/admin/login`](https://my-paysplit.vercel.app/admin/login) using the live reviewer credentials (`reviewer@paysplit.ng` / `PaySplitReview2026!`; when running locally with `SPRING_PROFILES_ACTIVE=local`, `admin@paysplit.ng` / `AdminPaySplit123!` is also seeded) and trigger a **Test Pay-In** to the customer's virtual account — or click **Run Now** on `/split-rules` when available salary balance is present.
6. **Audit Movements & Exports (`/split-history` & `/transactions`):**
   - Inspect per-rule execution outcomes, double-entry transaction records, downloadable **PDF receipts**, and **CSV / PDF account statements**.

### Verification & Test Commands

```bash
pnpm typecheck   # Strict TypeScript check (tsc --noEmit)
pnpm lint        # ESLint 9 flat-config check
pnpm test        # Vitest + React Testing Library unit & component suite
pnpm build       # Production Next.js 16 build verification
pnpm test:e2e    # Playwright E2E + @axe-core/playwright WCAG 2.2 AA audits
```

---

## Tool-Choice Writeup: Languages, Frameworks, Sandboxes, Platforms & Tools

> Full cross-stack architectural rationales and trade-offs are also documented in [`docs/TOOL_CHOICES.md`](docs/TOOL_CHOICES.md) and [`paysplit-backend/docs/TOOL_CHOICES.md`](https://github.com/TN-PaySplit/paysplit-backend/blob/main/docs/TOOL_CHOICES.md).

### 1. Languages

| Choice                                                                | Why We Chose It                                                                                                                                                                                                                            |
| :-------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **TypeScript 5.8 (`strict: true`, `noUncheckedIndexedAccess: true`)** | Eliminates runtime `undefined` property bugs, prevents floating-point/string money confusion, and enforces 1:1 compile-time alignment with OpenAPI-generated backend DTOs without `any` casts.                                             |
| **Java 21 LTS** _(Backend)_                                           | Provides Virtual Threads (`spring.threads.virtual.enabled=true`) for concurrent external HTTP calls (Paystack, Dojah, Brevo) with simple blocking code, strong numeric primitives (`long` kobo), and mature financial ecosystem libraries. |
| **SQL / PostgreSQL 16** _(Persistence)_                               | Enforces relational ACID constraints, `SELECT ... FOR UPDATE` row-level locks, unique idempotency indexes, and `CHECK (amount_minor > 0)` double-entry ledger invariants at the database engine level.                                     |

### 2. Frameworks & Core Libraries

| Choice                                                                  | Why We Chose It                                                                                                                                                                                                                                                                         |
| :---------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Next.js 16 (App Router) + React 19**                                  | Combines fast server-rendered marketing/layout shells, isolated route groups (`(marketing)`, `(auth)`, `(onboarding)`, `(dashboard)`, `(admin)`), `src/proxy.ts` server-side auth guarding, and built-in Route Handlers for the `/api/proxy/*` BFF cookie layer in one deployable unit. |
| **Tailwind CSS v4 + Radix UI / `shadcn/ui` + Sileo**                    | CSS-first `@theme` tokens map Figma design variables cleanly without runtime CSS-in-JS overhead; Radix primitives provide accessible focus traps, keyboard navigation, and ARIA semantics for WCAG 2.2 AA compliance.                                                                   |
| **TanStack Query v5 + React Hook Form + Zod v4**                        | TanStack Query provides deterministic cache invalidation across balances, wallets, split rules, and transactions after mutations; React Hook Form + Zod validate Naira-to-kobo amounts, 11-digit BVN/NIN inputs, and 10-digit NUBAN numbers before network submission.                  |
| **Spring Boot 4.2.0 + Spring Security 7 + Flyway** _(Backend)_          | Delivers modular starters, native Jackson 3 (`tools.jackson.*`), stateless JWT + RBAC security, RFC 9457 `ProblemDetail` error contracts, and deterministic versioned schema migrations (`V1`–`V7`, `ddl-auto: validate`).                                                              |
| **ShedLock (JDBC) + Caffeine + Bucket4j + OpenPDF `3.0.7`** _(Backend)_ | Replaces external Redis and headless Chromium with zero-cost, low-memory equivalents so distributed scheduler locking, bank-list caching, API rate limiting, and PDF receipt/statement generation run comfortably inside 512 MB RAM.                                                    |

### 3. External Sandboxes & Integrations

| Sandbox / Provider                                | Why We Chose It                                                                                                                                                                                                                                                                                                                                                                                                  |
| :------------------------------------------------ | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Paystack (Test Mode)**                          | Industry-standard Nigerian payment rail supporting Dedicated Virtual Accounts (DVA), bank directory & NUBAN account-name resolution, outward bank transfers, and HMAC-SHA512 signed webhooks behind our `PaymentProvider` port.                                                                                                                                                                                  |
| **Dojah (Sandbox)**                               | Purpose-built African KYC sandbox providing Nigerian BVN/NIN lookup and selfie liveness verification behind our `VerificationProvider` + `RegionRouter` port, paired with masked identifier storage and an International document fallback path.                                                                                                                                                                 |
| **Brevo (Free Tier HTTPS API) + Resend Fallback** | PaaS free tiers block outbound SMTP ports, and Resend's free sandbox restricts unverified-domain delivery to the account owner's email. Brevo's `/v3/smtp/email` HTTPS API (300 emails/day free) delivers real OTP and split-notification emails from a verified sender address to any reviewer's inbox without requiring a paid custom domain, while keeping Resend wired behind the same `EmailProvider` port. |

### 4. Hosting & Database Platforms (Free Tier)

| Platform                                         | Why We Chose It                                                                                                                                                                                                                                                                                     |
| :----------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Vercel Free Tier** _(Frontend + BFF)_          | Native Next.js 16 hosting with zero-config preview/production deployments, global edge TLS, and serverless Function execution (`maxDuration = 60`) for our same-origin `/api/proxy/*` BFF.                                                                                                          |
| **Koyeb Free Tier** _(Backend Docker Container)_ | Hosts our containerized Java 21 / Spring Boot API at `https://paysplit-api.cloud.mistral.run` for free. Tuned via Spring Boot extracted JAR layout (`jarmode=tools`), SerialGC, and tight JVM memory caps (`-Xmx128m -XX:MaxMetaspaceSize=150m`) to stay reliably under Koyeb's 512 MB RAM ceiling. |
| **Supabase Free Tier** _(Managed PostgreSQL 16)_ | Provides managed PostgreSQL 16 over IPv4 via **Supavisor Session Pooler (`:5432`)** — chosen specifically over Transaction Pooler (`:6543`) because Flyway advisory locks and Hibernate prepared statements require session-level connection stability.                                             |

### 5. Developer, Contract, Design & Quality Tools

| Tool                                                                           | Why We Chose It                                                                                                                                                                                                   |
| :----------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`springdoc-openapi` 3.2.1 + `openapi-typescript`**                           | Eliminates hand-coded DTO drift by generating frontend TypeScript contracts directly from the backend's OpenAPI 3.1 schema.                                                                                       |
| **Figma + Composio MCP**                                                       | Enabled direct programmatic extraction of color tokens, typography scales, spacing, and frame hierarchies from the official PaySplit Figma file (`lvhOGOmnrBQYJDRNdbIP9D`).                                       |
| **Vitest + React Testing Library + Playwright + `@axe-core/playwright`**       | Combines fast unit tests for kobo math, Zod schemas, and RFC 9457 error handling with browser E2E journeys and automated axe-core WCAG 2.2 AA accessibility scans across desktop (`1440px`) and mobile (`390px`). |
| **`pnpm` + Maven Wrapper (`./mvnw`) + Checkstyle + Testcontainers + WireMock** | Guarantees reproducible dependency resolution, zero-violation Java code hygiene, real PostgreSQL 16 integration testing, and deterministic sandbox webhook/HTTP simulation.                                       |
