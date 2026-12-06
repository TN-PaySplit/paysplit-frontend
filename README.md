# PaySplit Frontend (`TN-PaySplit/paysplit-frontend`)

Production-grade Next.js 16 + TypeScript web application for **PaySplit** — serving the public marketing experience, Customer dashboard/onboarding/split-rule builder, and isolated Admin operations console.

- **Live App (Vercel):** https://my-paysplit.vercel.app
- **Backend Repository:** [`TN-PaySplit/paysplit-backend`](https://github.com/TN-PaySplit/paysplit-backend)
- **Tool Choices & Architecture:** [`docs/TOOL_CHOICES.md`](docs/TOOL_CHOICES.md) and [`docs/design-system.md`](docs/design-system.md)

## Tech Stack
- **Framework:** Next.js 16 (App Router), React 19, TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`), `pnpm`
- **Styling & UI:** Tailwind CSS v4 (CSS-first `@theme`), Radix UI / `shadcn/ui`
- **Data & Auth:** Same-origin Next.js BFF proxy (`/api/proxy/*`, `HttpOnly` cookies), Next.js 16 `src/proxy.ts` server-side route guard, TanStack Query v5, React Hook Form + Zod, `openapi-typescript`
- **Testing & A11y:** Vitest, React Testing Library, Playwright, `@axe-core/playwright`

## Implemented Routes
- **Marketing, Legal & Customer Auth:** `/`, `/terms`, `/privacy`, `/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password`
- **Customer Onboarding:** `/onboarding/profile`, `/onboarding/kyc`, `/onboarding/liveness`
- **Customer App:** `/dashboard`, `/wallets`, `/wallets/[id]`, `/beneficiaries`, `/beneficiaries/[id]`, `/split-rules`, `/split-history`, `/transactions`, `/settings`
- **Isolated Admin Console:** `/admin/login`, `/admin/forgot-password`, `/admin/reset-password`, `/admin`, `/admin/users`, `/admin/users/[id]`, `/admin/transactions`, `/admin/pay-in`, `/admin/settings`

Protected customer and admin routes are guarded server-side in [`src/proxy.ts`](src/proxy.ts) by portal-isolated `HttpOnly` session cookies (`ps_session`/`ps_refresh` and `ps_admin_session`/`ps_admin_refresh`).

## Prerequisites
- **Node.js** `>= 20.9.0`
- **pnpm** `9.x`

## Local Setup & Running

1. **Install dependencies:**
   ```bash
   pnpm install
   ```
2. **Configure environment variables:**
   ```bash
   cp .env.example .env.local
   ```
   Ensure `BACKEND_API_URL` points to your running `paysplit-backend` instance (default `http://localhost:8080`).
3. **Run the development server:**
   ```bash
   pnpm dev
   ```
4. **Regenerate OpenAPI types from running backend:**
   ```bash
   pnpm api:types
   ```

## Verification Commands
```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm test:e2e
```
