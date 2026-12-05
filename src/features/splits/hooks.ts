"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/client";
import { ApiError } from "@/lib/api/problem-detail";
import { queryKeys } from "@/lib/api/query-keys";
import type { components } from "@/lib/api/schema";

export type SplitRule = components["schemas"]["SplitRuleResponse"];
export type SplitRulesOverview = components["schemas"]["SplitRulesOverviewResponse"];
export type DestinationOption = components["schemas"]["DestinationOptionDto"];
export type CreateSplitRulePayload = components["schemas"]["CreateSplitRuleRequest"];
export type UpdateSplitRulePayload = components["schemas"]["UpdateSplitRuleRequest"];
export type UpdateSplitRuleStatusPayload = components["schemas"]["UpdateSplitRuleStatusRequest"];

export type RunNowPreview = components["schemas"]["RunNowPreviewResponse"];
export type RunNowPreviewItem = components["schemas"]["RunNowPreviewItem"];
export type SplitExecutionSummary = components["schemas"]["SplitExecutionSummaryResponse"];
export type SplitExecutionDetail = components["schemas"]["SplitExecutionDetailResponse"];
export type SplitExecutionItem = components["schemas"]["SplitExecutionItemResponse"];
export type SplitHistoryPage = components["schemas"]["SplitHistoryPageResponse"];

export interface SplitRuleFilters {
  status?: "ALL" | "ACTIVE" | "PAUSED";
  search?: string;
}

export interface SplitHistoryFilters {
  status?: "ALL" | "COMPLETED" | "IN_PROGRESS" | "PARTIALLY_COMPLETED" | "FAILED";
  page?: number;
  size?: number;
}

function isNonRetryableClientError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.status === 401 || error.status === 403 || error.status === 404)
  );
}

export function useSplitRulesOverview(filters: SplitRuleFilters = {}, enabled = true) {
  const status = filters.status ?? "ALL";
  const search = filters.search ?? "";
  const params = new URLSearchParams();
  if (status !== "ALL") {
    params.set("status", status);
  }
  if (search.trim()) {
    params.set("search", search.trim());
  }
  const qs = params.toString();

  return useQuery({
    queryKey: queryKeys.splitRules.all(status, search),
    queryFn: () =>
      apiFetch<SplitRulesOverview>(`/v1/split-rules${qs ? `?${qs}` : ""}`),
    enabled,
    retry: (failureCount, error) =>
      isNonRetryableClientError(error) ? false : failureCount < 1,
  });
}

export function useCreateSplitRule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateSplitRulePayload) =>
      apiFetch<SplitRule>("/v1/split-rules", {
        method: "POST",
        body: payload,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.splitRules.root });
      void queryClient.invalidateQueries({ queryKey: queryKeys.splitHistory.runNowPreview });
    },
  });
}

export function useUpdateSplitRule(ruleId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateSplitRulePayload) =>
      apiFetch<SplitRule>(`/v1/split-rules/${ruleId}`, {
        method: "PATCH",
        body: payload,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.splitRules.root });
      void queryClient.invalidateQueries({ queryKey: queryKeys.splitHistory.runNowPreview });
    },
  });
}

export function useToggleSplitRuleStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ ruleId, status }: { ruleId: string; status: "ACTIVE" | "PAUSED" }) =>
      apiFetch<SplitRule>(`/v1/split-rules/${ruleId}/status`, {
        method: "PATCH",
        body: { status } satisfies UpdateSplitRuleStatusPayload,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.splitRules.root });
      void queryClient.invalidateQueries({ queryKey: queryKeys.splitHistory.runNowPreview });
    },
  });
}

export function useDeleteSplitRule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ruleId: string) =>
      apiFetch<void>(`/v1/split-rules/${ruleId}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.splitRules.root });
      void queryClient.invalidateQueries({ queryKey: queryKeys.splitHistory.runNowPreview });
    },
  });
}

export function useRunNowPreview(enabled = true) {
  return useQuery({
    queryKey: queryKeys.splitHistory.runNowPreview,
    queryFn: () => apiFetch<RunNowPreview>("/v1/splits/run-now/preview"),
    enabled,
    retry: (failureCount, error) =>
      isNonRetryableClientError(error) ? false : failureCount < 1,
  });
}

export function useExecuteRunNow() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      salaryDepositId,
      idempotencyKey,
    }: {
      salaryDepositId?: string;
      idempotencyKey: string;
    }) =>
      apiFetch<SplitExecutionDetail>("/v1/splits/run-now", {
        method: "POST",
        idempotencyKey,
        body: salaryDepositId ? { salaryDepositId } : {},
      }),
    onSuccess: (detail) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.splitRules.root });
      void queryClient.invalidateQueries({ queryKey: queryKeys.splitHistory.root });
      void queryClient.invalidateQueries({ queryKey: queryKeys.splitHistory.runNowPreview });
      void queryClient.invalidateQueries({ queryKey: queryKeys.wallets.all });
      if (detail.id) {
        queryClient.setQueryData(queryKeys.splitHistory.detail(detail.id), detail);
      }
    },
  });
}

export function useSplitHistory(filters: SplitHistoryFilters = {}, enabled = true) {
  const status = filters.status ?? "ALL";
  const page = filters.page ?? 0;
  const size = filters.size ?? 10;
  const params = new URLSearchParams();
  if (status !== "ALL") {
    params.set("status", status);
  }
  params.set("page", String(page));
  params.set("size", String(size));

  return useQuery({
    queryKey: queryKeys.splitHistory.all(status, page),
    queryFn: () => apiFetch<SplitHistoryPage>(`/v1/splits/history?${params.toString()}`),
    enabled,
    retry: (failureCount, error) =>
      isNonRetryableClientError(error) ? false : failureCount < 1,
  });
}

export function useSplitExecutionDetail(executionId: string | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.splitHistory.detail(executionId ?? ""),
    queryFn: () => apiFetch<SplitExecutionDetail>(`/v1/splits/history/${executionId}`),
    enabled: enabled && Boolean(executionId),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === "PENDING" || status === "IN_PROGRESS" ? 4000 : false;
    },
    retry: (failureCount, error) =>
      isNonRetryableClientError(error) ? false : failureCount < 1,
  });
}
