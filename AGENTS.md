# PaySplit Frontend — Engineering Rules (`TN-PaySplit/paysplit-frontend`)

## Project Context
PaySplit is a personal-finance salary-splitter web application (`TN-PaySplit/paysplit-frontend`, paired with `TN-PaySplit/paysplit-backend`) serving the public marketing landing page, Customer dashboard/onboarding, and isolated Admin operations portal.

## Verified Technology Stack
- **Framework & Language:** Next.js 16 App Router, React 19, TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`), `pnpm`.
- **Styling & UI:** Tailwind CSS v4 (CSS-first `@theme` in `globals.css`), Radix UI / `shadcn/ui` primitives.
- **Data & Forms:** Same-origin Next.js BFF proxy (`/api/proxy/*`), TanStack Query v5, React Hook Form + Zod, OpenAPI-generated TypeScript types (`openapi-typescript`).
- **Testing & Hosting:** Vitest + React Testing Library + Playwright + `@axe-core/playwright`, Vercel Free Tier.

## Non-Negotiable Engineering Invariants
1. **Strict Type Safety:** Zero `any`, zero unsafe casts. Consume OpenAPI-generated types from the backend contract rather than hand-coding conflicting DTO shapes.
2. **Same-Origin BFF Auth & Secrets:** All authenticated backend calls route through `/api/proxy/*` using `HttpOnly; Secure; SameSite=Lax` cookies (`ps_session` for customers, `ps_admin_session` for admins). NEVER store tokens in `localStorage` or `sessionStorage`. NEVER place secrets in `NEXT_PUBLIC_*` environment variables.
3. **Strict Figma Parity:** Inspect the `PaySplit` Figma file (`lvhOGOmnrBQYJDRNdbIP9D`) via Composio MCP before building screens. Match approved tokens, typography, spacing, and layouts—do not invent unapproved visual patterns.
4. **Complete Financial & UI States:** Every screen must implement `default`, `empty`, `loading`, `error`, and `success` states plus the relevant PRD empty/error states. Clearly distinguish expected salary dates from confirmed receipts and internal Wallet allocations from external Beneficiary transfers. Format currency accurately from integer minor units (`kobo -> ₦`).
5. **Accessibility & Responsiveness:** Meet WCAG 2.2 AA (semantic HTML, keyboard navigation, focus management, ARIA labels/errors, contrast). Desktop transaction tables must adapt cleanly to compact mobile card lists.
6. **Graceful Cold-Start & Error Handling:** Parse RFC 9457 `ProblemDetail` payloads cleanly and handle Koyeb free-tier wake-up delays/timeouts with clear, non-misleading user feedback.
7. **Verification Gate:** Run `pnpm typecheck && pnpm lint && pnpm test && pnpm build` before considering tasks complete.

## Skills & Subagent Index
- **Skills (`.agents/skills/`):**
  - `nextjs-bff-and-api-integration` — App Router groups, BFF cookies, OpenAPI typegen, TanStack Query, Zod
  - `figma-composio-implementation` — Composio Figma extraction, Tailwind v4 `@theme`, 5 UI + 12 PRD states
  - `frontend-testing-and-a11y` — Vitest, RTL, Playwright, `@axe-core/playwright`
  - `paysplit-pr-review-and-docs` — Pre-PR verification, docs & `TOOL_CHOICES.md`
  - `vercel-react-best-practices`, `vercel-composition-patterns`, `shadcn`, `accessibility`
- **Visual & A11y Auditor Subagent:** `.agents/agents/figma-parity-auditor.md`

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
