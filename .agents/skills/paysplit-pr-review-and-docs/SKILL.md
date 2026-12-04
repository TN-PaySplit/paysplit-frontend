---
name: paysplit-pr-review-and-docs
description: Use before committing changes, opening a pull request, or completing a feature or UI screen in paysplit-frontend.
---

# PaySplit Frontend PR Review & Documentation Standards

## 1. Pre-Commit / Pre-PR Checks
1. Inspect `git diff --stat` and `git diff` to ensure zero `.env.local` files, secrets, `NEXT_PUBLIC_` secret leaks, or `any` casts.
2. Verify all authenticated API calls go through `/api/proxy/*` (no direct backend token handling in client components).
3. Run `pnpm typecheck && pnpm lint && pnpm test && pnpm build`.
4. Invoke `.agents/agents/figma-parity-auditor.md` after completing major screens or design-system changes.

## 2. Commit & Documentation Hygiene
- Use Conventional Commits: `feat(dashboard): ...`, `fix(bff): ...`, `chore(ci): ...`, `docs(design): ...`.
- Keep `README.md`, `docs/design-system.md`, and `docs/TOOL_CHOICES.md` (required TN assessment deliverable) accurate whenever routes, tokens, dependencies, or environment variables change.
