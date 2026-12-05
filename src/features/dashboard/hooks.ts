"use client";

import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/client";
import { ApiError } from "@/lib/api/problem-detail";
import { queryKeys } from "@/lib/api/query-keys";
import type { components } from "@/lib/api/schema";

export type DashboardSummary = components["schemas"]["DashboardSummaryResponse"];
export type MonthlyCashFlowPoint = components["schemas"]["MonthlyCashFlowPoint"];

export function useDashboardSummary(months = 6, enabled = true) {
  return useQuery({
    queryKey: queryKeys.dashboard.summaryMonths(months),
    queryFn: () => apiFetch<DashboardSummary>(`/v1/dashboard/summary?months=${months}`),
    enabled,
    retry: (failureCount, error) =>
      error instanceof ApiError &&
      (error.status === 401 || error.status === 403 || error.status === 404)
        ? false
        : failureCount < 1,
  });
}
