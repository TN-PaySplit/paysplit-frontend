# PaySplit — Tool & Architecture Choices

This living document records and justifies every language, framework, sandbox, database, and platform choice across **TN-PaySplit** (`paysplit-frontend` + `paysplit-backend`).

## Frontend Architecture (`paysplit-frontend`)
- **Next.js 16 (App Router) + React 19 + TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`) + pnpm:** Delivers fast server-rendered marketing/layout shells, client-interactive financial views, and compile-time safety against missing property checks.
- **Same-Origin BFF Cookie Proxy (`/api/proxy/*`):** Vercel (`*.vercel.app`) and Koyeb (`*.koyeb.app`) are cross-site origins; modern browsers restrict third-party cookies, and `localStorage` tokens are vulnerable to XSS. Routing API calls through Next.js Route Handlers lets us store JWTs in `HttpOnly; Secure; SameSite=Lax` cookies (`ps_session`, `ps_admin_session`), prevent CORS issues, and surface friendly `503` feedback during Koyeb cold starts.
- **Tailwind CSS v4 + Radix UI / shadcn/ui:** CSS-first `@theme` variables map directly from the `PaySplit` Figma file (`lvhOGOmnrBQYJDRNdbIP9D`), paired with accessible WCAG 2.2 AA primitives.
- **TanStack Query v5 + React Hook Form + Zod + `openapi-typescript`:** Deterministic cache invalidation for financial states, exact integer minor-unit (`kobo`) parsing without floating-point drift, and compile-time contract sync against the backend `/v3/api-docs` OpenAPI 3.1 specification.
- **Vitest + React Testing Library + Playwright + `@axe-core/playwright`:** Covers unit money math, RFC 9457 `ProblemDetail` parsing, end-to-end user journeys, and automated WCAG 2.2 AA accessibility gates.

## Backend & External Sandboxes (`paysplit-backend`)
- **Java 21 LTS + Spring Boot 4.2.0 + Maven Wrapper:** Modular monolith with Virtual Threads, native Jackson 3, Flyway (`ddl-auto: validate`), double-entry ledger, and Hexagonal ports (`VerificationProvider`, `PaymentProvider`, `EmailProvider`).
- **Sandboxes & Hosting:** Dojah (Nigeria BVN/NIN + liveness), Paystack (Dedicated Virtual Accounts, NUBAN lookup, Transfers), Resend (transactional email), Supabase PostgreSQL 16 (Supavisor IPv4 Session Pooler `:5432`), Koyeb Free Tier (512 MB RAM), and Vercel Free Tier.

See [`TN-PaySplit/paysplit-backend/docs/TOOL_CHOICES.md`](https://github.com/TN-PaySplit/paysplit-backend/blob/main/docs/TOOL_CHOICES.md) for the full backend architectural justifications and ADRs.
