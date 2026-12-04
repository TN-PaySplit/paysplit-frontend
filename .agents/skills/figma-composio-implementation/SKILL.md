---
name: figma-composio-implementation
description: Use when extracting design tokens, inspecting frames, or implementing UI pages, modals, tables, or empty/error states from the PaySplit Figma file via Composio MCP.
---

# Figma Implementation via Composio MCP (PaySplit Frontend)

We do NOT have Figma Dev Mode enabled; inspect and implement the `PaySplit` Figma file (`lvhOGOmnrBQYJDRNdbIP9D`) using the **Composio MCP** Figma tools. Match the design closely—do not arbitrarily redesign, simplify, or introduce unapproved patterns.

## 1. Composio Figma Workflow
1. Look up target node IDs in [figma-node-map.md](./references/figma-node-map.md).
2. Read node hierarchy & layout properties with `FIGMA_GET_FILE_JSON` (always scope with `ids` using colon syntax `6101:33314` and modest `depth`, e.g., `2`–`4`).
3. Extract styles/tokens with `FIGMA_EXTRACT_DESIGN_TOKENS` and map them into Tailwind CSS v4 `@theme` variables in `src/app/globals.css`.
4. Visually inspect target screens by calling `FIGMA_RENDER_IMAGES_OF_FILE_NODES` on specific frame IDs before and during implementation.
5. Compose UI using `shadcn/ui` primitives (`src/components/ui/`) styled strictly to the Figma tokens.

## 2. Mandatory UI & Financial Fidelity Rules
- **All 5 UI States on Every Screen:** `default`, `empty`, `loading` (skeletons), `error` (actionable retry), and `success`.
- **All 12 PRD Empty/Error States:** No Wallets, No Beneficiaries, No Split Rules, No Salary Received, Salary Account Provisioning Pending, Salary Expected But Not Received, No Transactions, KYC Action Required, Provider Temporarily Unavailable, Split Pending/Partially Completed/Failed, Transfer Pending/Failed, No Admin Test Runs.
- **Financial Clarity:**
  - Always label Expected Salary Date as **Expected**, never confirmed.
  - Distinguish incoming salary from internal Wallet allocations and external Beneficiary transfers.
  - Format amounts consistently from kobo (`₦50,000.00`).
  - Mask Beneficiary account numbers by default (`****6789`).
- **Responsive Design:** Desktop data tables MUST adapt cleanly to compact mobile card lists without horizontal overflow.

## Verification Checklist
- [ ] Rendered Figma frame compared visually against implemented screen on desktop (`1440px`) and mobile (`390px`).
- [ ] All 5 UI states and applicable PRD states verified.
- [ ] Zero hardcoded unapproved hex colors outside `@theme` design tokens.
