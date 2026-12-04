# PaySplit Design System (`PaySplit` Figma `lvhOGOmnrBQYJDRNdbIP9D`)

Tokens, typography, layout patterns, reusable components, and Figma-to-PRD/WCAG 2.2 AA alignment decisions extracted via Composio MCP from `Style Guide / Design system` (`1:5`), `Landing Page` (`1:2`), `Web App design` (`1:8`), and `App Design` (`1:9`).

---

## 1. Color System (`src/app/globals.css` `@theme`)

| Token Group | Figma Name | Hex | Usage |
| :--- | :--- | :--- | :--- |
| **Brand Primary** | `Blue 500` (`--color-brand-500`) | `#33A7F5` | Primary CTA buttons, active nav underline, progress fill, PaySplit circle mark |
| **Brand Hover** | `Blue 600` (`--color-brand-600`) | `#2986C4` | Primary button hover/pressed, focus outline |
| **Brand Text / Link** | `Blue 700` (`--color-brand-700`) | `#1F6493` | WCAG 2.2 AA (`6.37:1`) accessible blue text, breadcrumbs, text links on white/tint |
| **Brand Tints** | `Blue 50`–`Blue 200` | `#EBF6FE`–`#ADDCFB` | KPI card gradients (`.bg-kpi-gradient`), KYC stepper sidebar, inactive button fill |
| **Brand Darks** | `Blue 800`–`Blue 850` | `#144362`, `#0F324A` | Dark hero radial glow (`.bg-paysplit-hero`), dashboard header banner |
| **Neutrals & Surfaces** | `White`, `fbfbfb`, `F7F7F7`, `Gray 50`–`850`, `Black` | `#FFFFFF` → `#000000` | Outer `SurfaceFrame` (`#FBFBFB`), crisp `#FFFFFF` inner cards, `#EBEBEB` borders, `#D7D7D7` input borders |
| **Success** | `Green Accent` + AA pairing | `#34C759` / `#EBF9EE` / `#15803D` | `Success` / `Completed` / `Active` / `Approved` badges and positive inflows |
| **Danger** | `Red Accent` + AA pairing | `#FF383C` / `#FFF0F0` / `#C81E1E` | `Failed` / `Rejected` / `Unavailable` badges, destructive actions, validation errors |
| **Warning** | `Orange Accent` + AA pairing | `#FF9538` / `#FFF6EC` / `#B45309` | `Pending` / `Retrying` / `Action Required` / `Partially Completed` badges |

---

## 2. Typography & Formatting
- **Font Family:** `Inter` (`next/font/google`, weights `400`, `500`, `600`, `700`, `--font-inter`).
- **Monetary Numerals:** Always apply `.tabular-money` (`font-variant-numeric: tabular-nums lining-nums`) for aligned Naira (`₦`) figures and tables.
- **Scale:**
  - Marketing Hero H1: `36px–56px` bold (`tracking-tight`, `leading-[1.08]`)
  - Page Header H1: `24px–28px` bold (`tracking-tight`)
  - KPI Balance Value: `24px–26px` bold
  - Section Title: `16px` semibold (`CardTitle`)
  - Body / Table / Input: `14px` regular/medium
  - Table Headers / Captions / Badges: `12px` medium

---

## 3. Layout, Surfaces & Responsive Breakpoints
- **Max Container Width:** `1280px` centered (`px-4 sm:px-6 lg:px-8`).
- **Double-Nested Card Surface Pattern:** Outer `SurfaceFrame` (`rounded-[20px] border-gray-100 bg-surface-subtle p-4 sm:p-5`) wrapping crisp white inner `Card` (`rounded-2xl border-gray-100 bg-white`) and `Table` containers.
- **Breakpoints:**
  - Desktop (`>= 768px`, `1440px` Figma target): `TopNav` centered tabs + full `Table` views.
  - Mobile (`< 768px`, `390px` target): Customer `MobileBottomNav` floating pill bar (`Home`, `History`, `Wallet`, `Split Rules`) + `ResponsiveDataView` collapsing tables to stacked mobile cards.

---

## 4. Navigation Patterns
- **Customer Portal (`TopNav portal="customer"`):** `Dashboard` (`/dashboard`), `Transactions` (`/transactions`), `Destinations` (`/wallets`), `Split Rules` (`/split-rules`), plus right-aligned Search, Notifications bell, and Profile pill.
- **Admin Portal (`TopNav portal="admin"`):** `Overview` (`/admin`), `Manage Users` (`/admin/users`), `Settings` (`/admin/settings`).
- **Auth / Onboarding:** Minimal header with `PaySplitLogo` and centered form / 2-column `OnboardingStepper` (`#EBF6FE` sidebar + form card).

---

## 5. Reusable Component Inventory
- **Layout:** `TopNav`, `MobileBottomNav`, `PageHeader`, `PaySplitLogo`
- **Surfaces & Data:** `SurfaceFrame`, `Card`, `KpiCard`, `Table`, `Pagination`, `ResponsiveDataView`, `WalletCard`
- **Controls & Forms:** `Button` (`primary`, `inactive`, `outline`, `brandOutline`, `darkOutline`, `textlink`, `destructive`, `ghost`; sizes `lg`, `md`, `sm`, `icon`), `Label`, `Input`, `PasswordInput`, `SearchInput`, `FormFieldError`, `SegmentedTabs`, `PrioritySlider` (`1–10`), `Dialog`, `OnboardingStepper`
- **Feedback & States:** `StatusBadge`, `CategoryBadge`, `EmptyState`, `ErrorBanner`, `LoadingSkeleton`

---

## 6. Figma-vs-PRD & WCAG 2.2 AA Alignment Decisions
1. **Brand Blue & Accent Text Contrast (WCAG 2.2 AA):** Figma's `#33A7F5` (`2.62:1` with white) and `#34C759` (`2.22:1` on white) fail `4.5:1` for normal text. We preserve `#33A7F5` for icons, brand mark, progress fills, and active nav underlines, while using Figma's `Blue 700` (`#1F6493`, `6.36:1`) for primary CTA buttons with white text (`Blue 800` `#144362` on hover) and links, and `#15803D` / `#C81E1E` / `#B45309` on soft pill backgrounds for status badges.
2. **Statement Export Formats (PRD FR-22/23):** Transactions Figma shows `Export Statement CSV`; Phase 6 will provide both **CSV** and **PDF** export actions as required by PRD.
3. **Navigation Label Consistency:** Customer `TopNav` standardizes on `Destinations` (matching `Navigations` & `Destinations` frames) covering both Wallets and Beneficiaries via `SegmentedTabs`.
4. **Priority Scale (PRD FR-15):** Figma's `Style Guide` slider shows `0–10`; `PrioritySlider` strictly enforces `1–10` (`Priority 1` highest, `Priority 10` lowest) per PRD FR-15.
5. **Admin Overview Copy:** Figma's `Admin Overview` uses placeholder HR terms (`Enrolled Employees`); Phase 6 admin views will use PRD-accurate terms (`Registered Users`, `Verified Users`, `Pending Verification`, `Total Salary Paid`).
6. **Transaction Sign & Wallet Target Clarity:** Confirmed inflows show `+` green (`#15803D`), outflows show `-` blue/red/neutral distinctly, and `WalletCard` omits target progress bars when no target is configured (PRD FR-10).
