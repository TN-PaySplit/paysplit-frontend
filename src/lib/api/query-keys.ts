export const queryKeys = {
  auth: {
    me: ["auth", "me"] as const,
  },
  kyc: {
    status: ["kyc", "status"] as const,
  },
  onboarding: {
    status: ["onboarding", "status"] as const,
  },
  account: {
    salary: ["account", "salary"] as const,
  },
  wallets: {
    all: ["wallets"] as const,
    detail: (id: string) => ["wallets", id] as const,
    activity: (filters: Record<string, string | number | undefined>) =>
      ["wallets", "activity", filters] as const,
    detailActivity: (id: string, filters: Record<string, string | number | undefined>) =>
      ["wallets", id, "activity", filters] as const,
  },
  beneficiaries: {
    all: ["beneficiaries"] as const,
    detail: (id: string) => ["beneficiaries", id] as const,
    banks: ["beneficiaries", "banks"] as const,
    resolve: (bankCode: string, accountNumber: string) =>
      ["beneficiaries", "resolve", bankCode, accountNumber] as const,
  },
  splitRules: {
    all: (status?: string, search?: string) =>
      ["split-rules", { status: status ?? "ALL", search: search ?? "" }] as const,
    root: ["split-rules"] as const,
    detail: (id: string) => ["split-rules", id] as const,
  },
  splitHistory: {
    root: ["split-history"] as const,
    all: (status = "ALL", page = 0) => ["split-history", { status, page }] as const,
    detail: (id: string) => ["split-history", id] as const,
    runNowPreview: ["splits", "run-now-preview"] as const,
  },
  transactions: {
    root: ["transactions"] as const,
    list: (filters: Record<string, string | number | undefined>) =>
      ["transactions", filters] as const,
    detail: (id: string) => ["transactions", id] as const,
  },
  dashboard: {
    summary: ["dashboard", "summary"] as const,
    summaryMonths: (months = 6) => ["dashboard", "summary", { months }] as const,
  },
  profile: {
    detail: ["profile", "detail"] as const,
  },
  notifications: {
    list: ["notifications"] as const,
    preferences: ["notifications", "preferences"] as const,
  },
  admin: {
    root: ["admin"] as const,
    me: ["admin", "me"] as const,
    overview: ["admin", "overview"] as const,
    users: (filters: Record<string, string | number | undefined>) =>
      ["admin", "users", filters] as const,
    userDetail: (id: string) => ["admin", "users", id] as const,
    transactions: (filters: Record<string, string | number | undefined>) =>
      ["admin", "transactions", filters] as const,
    auditLogs: (filters: Record<string, string | number | undefined>) =>
      ["admin", "audit-logs", filters] as const,
    payIns: (page = 0) => ["admin", "pay-ins", { page }] as const,
    systemStatus: ["admin", "system-status"] as const,
  },
} as const;
