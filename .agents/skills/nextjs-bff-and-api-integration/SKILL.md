---
name: nextjs-bff-and-api-integration
description: Use when building Next.js App Router pages, BFF proxy routes, auth cookies, OpenAPI type generation, TanStack Query hooks, or React Hook Form + Zod forms in paysplit-frontend.
---

# Next.js 16 BFF, Auth & API Integration Standards

## 1. App Router Route Groups
Organize routes cleanly under `src/app/`:
- `(marketing)/` — Public landing page (`/`)
- `(auth)/` — Customer auth (`/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password`)
- `(onboarding)/` — Resumable KYC & profile setup (`/onboarding/profile`, `/onboarding/kyc`, `/onboarding/liveness`)
- `(dashboard)/` — Customer app (`/dashboard`, `/wallets`, `/wallets/[id]`, `/beneficiaries`, `/beneficiaries/[id]`, `/split-rules`, `/split-history`, `/transactions`, `/analytics`, `/settings`)
- `(admin)/` — Isolated Admin portal (`/admin/login`, `/admin/forgot-password`, `/admin`, `/admin/users`, `/admin/users/[id]`, `/admin/transactions`, `/admin/pay-in`, `/admin/settings`)

## 2. Same-Origin BFF Cookie Proxy (`/api/proxy/*`)
- Browser components NEVER call the Koyeb backend URL directly with bearer tokens and NEVER store JWTs in `localStorage`/`sessionStorage`.
- Auth endpoints (`/api/auth/login`, `/api/admin/auth/login`, `/api/auth/logout`, `/api/auth/refresh`) set `HttpOnly; Secure; SameSite=Lax; Path=/` cookies:
  - Customer cookie: `ps_session`
  - Admin cookie: `ps_admin_session`
- `/api/proxy/[...path]` reads the appropriate cookie on the server, forwards `Authorization: Bearer <jwt>` + `Idempotency-Key` (for mutations) to `BACKEND_API_URL`, handles one transparent refresh on `401`, and surfaces RFC 9457 `ProblemDetail` responses cleanly.
- Never expose backend secrets in `NEXT_PUBLIC_*`.

## 3. OpenAPI Types, TanStack Query & Zod Forms
- Generate TypeScript types via `openapi-typescript` into `src/lib/api/schema.d.ts`. Zero `any`.
- Use TanStack Query v5 with centralized query key factories (`queryKeys.wallets.detail(id)`), deterministic invalidation after mutations, and conservative retry/polling for async KYC & transfer reconciliation.
- Handle Koyeb free-tier cold-start delays (>5s) with friendly loading feedback ("Waking up server...") and safe retry UX (never re-submitting non-idempotent POSTs blindly).
- Use React Hook Form + Zod; convert user decimal Naira input (`"1500.50"`) to integer minor units (`150050` kobo) safely without floating-point errors (`Math.round` on split integer/decimal parts, not `parseFloat * 100`).

## Verification Checklist
- [ ] Zero `localStorage`/`sessionStorage` token usage and zero `NEXT_PUBLIC_*` secrets.
- [ ] All API DTO types reference generated OpenAPI types.
- [ ] `pnpm typecheck && pnpm lint && pnpm build` pass cleanly.
