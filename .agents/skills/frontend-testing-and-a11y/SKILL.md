---
name: frontend-testing-and-a11y
description: Use when writing Vitest/RTL unit tests, Playwright E2E tests, or WCAG 2.2 AA accessibility audits in paysplit-frontend.
---

# Frontend Testing & WCAG 2.2 AA Accessibility Standards

## 1. Unit & Component Tests (Vitest + React Testing Library)
- Test kobo-to-Naira formatting and decimal-input-to-kobo parsing (no floating-point errors).
- Test Zod form validation and accessible error rendering (`aria-invalid="true"`, `aria-describedby` linked to error text) for Registration, Profile/KYC, Wallet, Beneficiary, and Split Rule forms.
- Test BFF RFC 9457 `ProblemDetail` error mapping and all 5 UI states (`default`, `empty`, `loading`, `error`, `success`).

## 2. End-to-End & Accessibility Tests (Playwright + `@axe-core/playwright`)
- Verify core flows against mocked/test BFF routes or local backend:
  - Registration, email verification prompt, and resumable KYC gating.
  - Creating Wallet/Beneficiary + Split Rule (including 1-rule-per-destination guard).
  - Dashboard balances, `Run Now` preview & confirmation, Transactions + Receipt view.
  - Admin Login + Admin Pay-In eligibility guard.
- Run `@axe-core/playwright` on every core route (desktop `1440x900` and mobile `390x844`): **zero `critical` or `serious` WCAG 2.2 AA violations**.
- Verify keyboard-only navigation (`Tab`, `Enter`, `Escape` on dialogs/drawers) and no horizontal scroll overflow on mobile.

## Verification Checklist
- [ ] `pnpm typecheck` passes with zero errors.
- [ ] `pnpm lint` passes with zero errors.
- [ ] `pnpm test` (Vitest) passes with zero skipped financial/form assertions.
- [ ] `pnpm build` succeeds cleanly.
