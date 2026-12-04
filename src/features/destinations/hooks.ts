"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/client";
import { ApiError } from "@/lib/api/problem-detail";
import { queryKeys } from "@/lib/api/query-keys";
import type { components } from "@/lib/api/schema";

export type WalletSummary = components["schemas"]["WalletSummaryResponse"];
export type WalletDetail = components["schemas"]["WalletDetailResponse"];
export type WalletActivityPage = components["schemas"]["WalletActivityPageResponse"];
export type WalletActivityItem = components["schemas"]["WalletActivityItem"];
export type CreateWalletPayload = components["schemas"]["CreateWalletRequest"];
export type UpdateWalletPayload = components["schemas"]["UpdateWalletRequest"];
export type MoveToSalaryPayload = components["schemas"]["MoveToSalaryRequest"];
export type MoveToSalaryResult = components["schemas"]["MoveToSalaryResponse"];

export type BankOption = components["schemas"]["BankDto"];
export type ResolveBankAccountResult = components["schemas"]["ResolveBankAccountResponse"];
export type BeneficiarySummary = components["schemas"]["BeneficiaryResponse"];
export type CreateBeneficiaryPayload = components["schemas"]["CreateBeneficiaryRequest"];
export type UpdateBeneficiaryPayload = components["schemas"]["UpdateBeneficiaryRequest"];

export interface WalletActivityFilters {
  direction?: "ALL" | "IN" | "OUT";
  search?: string;
  page?: number;
  size?: number;
}

function isNonRetryableClientError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.status === 401 || error.status === 403 || error.status === 404)
  );
}

function buildActivityQuery(filters: WalletActivityFilters): string {
  const params = new URLSearchParams();
  if (filters.direction && filters.direction !== "ALL") {
    params.set("direction", filters.direction);
  }
  if (filters.search && filters.search.trim()) {
    params.set("search", filters.search.trim());
  }
  params.set("page", String(filters.page ?? 0));
  params.set("size", String(filters.size ?? 10));
  return params.toString();
}

export function useWallets(enabled = true) {
  return useQuery({
    queryKey: queryKeys.wallets.all,
    queryFn: () => apiFetch<WalletSummary[]>("/v1/wallets"),
    enabled,
    retry: (failureCount, error) =>
      isNonRetryableClientError(error) ? false : failureCount < 1,
  });
}

export function useWalletDetail(walletId: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.wallets.detail(walletId),
    queryFn: () => apiFetch<WalletDetail>(`/v1/wallets/${walletId}`),
    enabled: enabled && Boolean(walletId),
    retry: (failureCount, error) =>
      isNonRetryableClientError(error) ? false : failureCount < 1,
  });
}

export function useAllWalletActivity(filters: WalletActivityFilters, enabled = true) {
  const queryFilterKey = {
    direction: filters.direction ?? "ALL",
    search: filters.search ?? "",
    page: filters.page ?? 0,
    size: filters.size ?? 10,
  };
  return useQuery({
    queryKey: queryKeys.wallets.activity(queryFilterKey),
    queryFn: () =>
      apiFetch<WalletActivityPage>(`/v1/wallets/activity?${buildActivityQuery(filters)}`),
    enabled,
    retry: (failureCount, error) =>
      isNonRetryableClientError(error) ? false : failureCount < 1,
  });
}

export function useWalletActivity(
  walletId: string,
  filters: WalletActivityFilters,
  enabled = true
) {
  const queryFilterKey = {
    direction: filters.direction ?? "ALL",
    search: filters.search ?? "",
    page: filters.page ?? 0,
    size: filters.size ?? 10,
  };
  return useQuery({
    queryKey: queryKeys.wallets.detailActivity(walletId, queryFilterKey),
    queryFn: () =>
      apiFetch<WalletActivityPage>(
        `/v1/wallets/${walletId}/activity?${buildActivityQuery(filters)}`
      ),
    enabled: enabled && Boolean(walletId),
    retry: (failureCount, error) =>
      isNonRetryableClientError(error) ? false : failureCount < 1,
  });
}

export function useCreateWallet() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateWalletPayload) =>
      apiFetch<WalletSummary>("/v1/wallets", {
        method: "POST",
        body: payload,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.wallets.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.summary });
    },
  });
}

export function useUpdateWallet(walletId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateWalletPayload) =>
      apiFetch<WalletDetail>(`/v1/wallets/${walletId}`, {
        method: "PATCH",
        body: payload,
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.wallets.detail(walletId), updated);
      void queryClient.invalidateQueries({ queryKey: queryKeys.wallets.all });
    },
  });
}

export function useDeleteWallet() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (walletId: string) =>
      apiFetch<void>(`/v1/wallets/${walletId}`, {
        method: "DELETE",
      }),
    onSuccess: (_data, walletId) => {
      queryClient.removeQueries({ queryKey: queryKeys.wallets.detail(walletId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.wallets.all });
    },
  });
}

export function useMoveToSalary(walletId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: MoveToSalaryPayload) =>
      apiFetch<MoveToSalaryResult>(`/v1/wallets/${walletId}/move-to-salary`, {
        method: "POST",
        body: payload,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.wallets.detail(walletId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.wallets.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.summary });
    },
  });
}

export function useBanks(country = "NG", enabled = true) {
  return useQuery({
    queryKey: [...queryKeys.beneficiaries.banks, country] as const,
    queryFn: () =>
      apiFetch<BankOption[]>(`/v1/banks?country=${encodeURIComponent(country)}`),
    enabled,
    staleTime: 1000 * 60 * 60,
  });
}

export function useResolveBankAccount(bankCode: string, accountNumber: string) {
  const trimmedCode = bankCode.trim();
  const trimmedNumber = accountNumber.trim();
  const isReady = Boolean(trimmedCode) && /^\d{10}$/.test(trimmedNumber);

  return useQuery({
    queryKey: queryKeys.beneficiaries.resolve(trimmedCode, trimmedNumber),
    queryFn: () =>
      apiFetch<ResolveBankAccountResult>("/v1/banks/resolve", {
        method: "POST",
        body: { bankCode: trimmedCode, accountNumber: trimmedNumber },
      }),
    enabled: isReady,
    retry: false,
    staleTime: 1000 * 60 * 10,
  });
}

export function useBeneficiaries(enabled = true) {
  return useQuery({
    queryKey: queryKeys.beneficiaries.all,
    queryFn: () => apiFetch<BeneficiarySummary[]>("/v1/beneficiaries"),
    enabled,
    retry: (failureCount, error) =>
      isNonRetryableClientError(error) ? false : failureCount < 1,
  });
}

export function useBeneficiaryDetail(beneficiaryId: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.beneficiaries.detail(beneficiaryId),
    queryFn: () => apiFetch<BeneficiarySummary>(`/v1/beneficiaries/${beneficiaryId}`),
    enabled: enabled && Boolean(beneficiaryId),
    retry: (failureCount, error) =>
      isNonRetryableClientError(error) ? false : failureCount < 1,
  });
}

export function useCreateBeneficiary() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateBeneficiaryPayload) =>
      apiFetch<BeneficiarySummary>("/v1/beneficiaries", {
        method: "POST",
        body: payload,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.beneficiaries.all });
    },
  });
}

export function useUpdateBeneficiary(beneficiaryId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateBeneficiaryPayload) =>
      apiFetch<BeneficiarySummary>(`/v1/beneficiaries/${beneficiaryId}`, {
        method: "PATCH",
        body: payload,
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.beneficiaries.detail(beneficiaryId), updated);
      void queryClient.invalidateQueries({ queryKey: queryKeys.beneficiaries.all });
    },
  });
}

export function useDeleteBeneficiary() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (beneficiaryId: string) =>
      apiFetch<void>(`/v1/beneficiaries/${beneficiaryId}`, {
        method: "DELETE",
      }),
    onSuccess: (_data, beneficiaryId) => {
      queryClient.removeQueries({
        queryKey: queryKeys.beneficiaries.detail(beneficiaryId),
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.beneficiaries.all });
    },
  });
}
