# PaySplit Figma Node Map (`file_key: lvhOGOmnrBQYJDRNdbIP9D`)

Verified via Composio MCP (`FIGMA_GET_FILE_METADATA` + `FIGMA_GET_FILE_JSON`). Always convert URL hyphen IDs (`1-8`) to colon IDs (`1:8`) when passing `ids` to Composio Figma tools.

## Top-Level Pages
- `0:1` — **Cover Page** (`6418:11665`)
- `1:2` — **Landing Page** (`6418:11594`)
- `1:5` — **Style Guide / Design system**
  - `6609:15438` — Colors
  - `6609:14348` — Cards (Stepper, Priority Slider, Notification Stack)
  - `6609:15953` — Navigations (Mobile Floating Pill + Web TopNav)
  - `6609:15762` — Buttons (Large & Small variants)
- `1:7` — **Icons** (`21:1358`)
- `1:8` — **Web App design** (Primary implementation target)
- `1:9` — **App Design** (Mobile reference for parity)
- `1:10` — **Design Walkthrough** (`6916:9972`)

## Web App Sections & Verified Frame IDs (`1:8`)

### Customer User Flow (`6455:16468`)
- `6101:33312` — **Authentication**
  - Landing variants: `6239:53804`, `6239:53883`, `6239:54028`, `6239:53956`, `6239:54100`
  - Auth Modals: `6016:25416`, `6016:25789`, `6016:26064`, `6026:26835`
- `6101:33313` — **KYC**
  - Steps & States: `6096:31261` (Profile Basics), `6101:32131`, `6517:12778`, `6101:32361`, `6101:32605`, `6412:10465`, Modal `6101:33210`
- `6101:33314` — **Dashboard**
  - Main states: `6003:23263` (Populated Dashboard), `6170:43282`, `6170:43778`, `6517:11974`, `6510:11399`
  - Modals / Cards: `6170:43191`, `6170:44337`, `6510:10395`
- `6113:34493` — **Setup Checklist** (Progressive onboarding dashboard states)
- `6170:43030` — **Split Rules**
  - Screens: `6057:29667` (Rules list + salary baseline progress), `6170:42046`, Create/Edit Rule Modal `6170:42536`
- `6170:44387` — **Transactions**
  - Screens: `6049:27749` (Transaction & Splits History), `6170:44388` (Receipt), Modal `6517:13016`
- `6170:44875` — **My Wallet / Destinations**
  - Screens: `6049:28190` (Wallets & Activity), `6451:13405`, `6170:44876` (Create New Wallet), `6239:54200`, `6451:14445`, `6245:55273`, Modals `6170:45279`, `6245:55671`
- `6184:45478` — **Profile & Setting** (`6187:45479`)
- `6211:49391` — **Analytics** (`6211:49392`)

### Admin Flow (`6649:8611` — Section 3)
- `6455:16469` — **Admin Login** (`6640:7833`)
- `6455:17241` — **Admin Dashboard Overview** (`6464:17770`)
- `6464:19584` — **Manage Users** (`6464:19586`, `6497:6526`, `6560:14249`, `6560:15035`, `6560:16571`, `6634:6464`, `6640:8085`)
- `6464:21345` — **Admin Settings** (`6464:20118`)
