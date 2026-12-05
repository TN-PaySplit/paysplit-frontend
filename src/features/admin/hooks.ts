"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { UserProfile } from "@/features/auth/hooks";
import { apiFetch } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import type { components } from "@/lib/api/schema";

export type AdminOverview = components["schemas"]["AdminOverviewResponse"];
export type AdminRecentUser = components["schemas"]["AdminRecentUserDto"];
export type AdminRecentSalaryPayment = components["schemas"]["AdminRecentSalaryPaymentDto"];
export type AdminUsersPage = components["schemas"]["AdminUsersPageResponse"];
export type AdminUserRow = components["schemas"]["AdminUserRowDto"];
export type AdminUserDetail = components["schemas"]["AdminUserDetailResponse"];
export type AdminTestPayInPage = components["schemas"]["AdminTestPayInPageResponse"];
export type AdminTestPayIn = components["schemas"]["AdminTestPayInDto"];
export type AdminTransactionsPage = components["schemas"]["AdminTransactionsPageResponse"];
export type AdminAuditLogPage = components["schemas"]["AdminAuditLogPageResponse"];
export type AdminSystemStatus = components["schemas"]["AdminSystemStatusResponse"];

export type ProfileSettings = components["schemas"]["ProfileSettingsResponse"];
export type MessageResult = components["schemas"]["MessageResponse"];

export function useAdminOverview() {
  return useQuery({
    queryKey: queryKeys.admin.overview,
    queryFn: () => apiFetch<AdminOverview>("/v1/admin/overview"),
  });
}

export interface AdminUsersFilters {
  search?: string;
  kycStatus?: string;
  accountStatus?: string;
  page?: number;
  size?: number;
}

export function useAdminUsers(filters: AdminUsersFilters = {}) {
  const params = new URLSearchParams();
  if (filters.search?.trim()) params.set("search", filters.search.trim());
  if (filters.kycStatus && filters.kycStatus !== "ALL") params.set("kycStatus", filters.kycStatus);
  if (filters.accountStatus && filters.accountStatus !== "ALL") {
    params.set("accountStatus", filters.accountStatus);
  }
  params.set("page", String(filters.page ?? 0));
  params.set("size", String(filters.size ?? 10));

  const queryStr = params.toString();
  return useQuery({
    queryKey: queryKeys.admin.users({ ...filters }),
    queryFn: () => apiFetch<AdminUsersPage>(`/v1/admin/users?${queryStr}`),
  });
}

export function useAdminUserDetail(userId: string) {
  return useQuery({
    queryKey: queryKeys.admin.userDetail(userId),
    queryFn: () => apiFetch<AdminUserDetail>(`/v1/admin/users/${userId}`),
    enabled: Boolean(userId),
  });
}

export function useUpdateAdminUserStatus(userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: components["schemas"]["UpdateUserStatusRequest"]) =>
      apiFetch<AdminUserDetail>(`/v1/admin/users/${userId}/status`, {
        method: "PATCH",
        body: payload,
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.admin.userDetail(userId), updated);
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.overview });
      void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      void queryClient.invalidateQueries({ queryKey: ["admin", "audit-logs"] });
    },
  });
}

export function useReviewAdminUserKyc(userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: components["schemas"]["AdminKycReviewRequest"]) =>
      apiFetch<AdminUserDetail>(`/v1/admin/users/${userId}/kyc-review`, {
        method: "POST",
        body: payload,
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.admin.userDetail(userId), updated);
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.overview });
      void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      void queryClient.invalidateQueries({ queryKey: ["admin", "audit-logs"] });
    },
  });
}

export function useAdminTestPayIns(page = 0, size = 10) {
  return useQuery({
    queryKey: queryKeys.admin.payIns(page),
    queryFn: () => apiFetch<AdminTestPayInPage>(`/v1/admin/pay-ins?page=${page}&size=${size}`),
  });
}

export function useSimulateAdminPayIn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      payload: components["schemas"]["SimulateSalaryPayInRequest"];
      idempotencyKey: string;
    }) =>
      apiFetch<AdminTestPayIn>("/v1/admin/pay-ins", {
        method: "POST",
        headers: { "Idempotency-Key": input.idempotencyKey },
        body: input.payload,
      }),
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.overview });
      void queryClient.invalidateQueries({ queryKey: ["admin", "pay-ins"] });
      void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      if (created.targetUserId) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.admin.userDetail(created.targetUserId),
        });
      }
      void queryClient.invalidateQueries({ queryKey: ["admin", "transactions"] });
      void queryClient.invalidateQueries({ queryKey: ["admin", "audit-logs"] });
    },
  });
}

export interface AdminTransactionsFilters {
  type?: string;
  status?: string;
  search?: string;
  page?: number;
  size?: number;
}

export function useAdminTransactions(filters: AdminTransactionsFilters = {}) {
  const params = new URLSearchParams();
  if (filters.type && filters.type !== "ALL") params.set("type", filters.type);
  if (filters.status && filters.status !== "ALL") params.set("status", filters.status);
  if (filters.search?.trim()) params.set("search", filters.search.trim());
  params.set("page", String(filters.page ?? 0));
  params.set("size", String(filters.size ?? 15));

  return useQuery({
    queryKey: queryKeys.admin.transactions({ ...filters }),
    queryFn: () => apiFetch<AdminTransactionsPage>(`/v1/admin/transactions?${params.toString()}`),
  });
}

export function useAdminAuditLogs(filters: { search?: string; page?: number; size?: number } = {}) {
  const params = new URLSearchParams();
  if (filters.search?.trim()) params.set("search", filters.search.trim());
  params.set("page", String(filters.page ?? 0));
  params.set("size", String(filters.size ?? 15));

  return useQuery({
    queryKey: queryKeys.admin.auditLogs({ ...filters }),
    queryFn: () => apiFetch<AdminAuditLogPage>(`/v1/admin/audit-logs?${params.toString()}`),
  });
}

export function useAdminSystemStatus() {
  return useQuery({
    queryKey: queryKeys.admin.systemStatus,
    queryFn: () => apiFetch<AdminSystemStatus>("/v1/admin/system-status"),
  });
}

export function useUpdateAdminProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: components["schemas"]["UpdateProfileSettingsRequest"]) =>
      apiFetch<ProfileSettings>("/v1/admin/settings/profile", {
        method: "PATCH",
        body: payload,
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData<UserProfile | undefined>(queryKeys.admin.me, (prev) =>
        prev
          ? {
              ...prev,
              firstName: updated.firstName,
              lastName: updated.lastName,
              phoneNumber: updated.phoneNumber,
              timezone: updated.timezone,
            }
          : prev
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.me });
    },
  });
}

export function useChangeAdminPassword() {
  return useMutation({
    mutationFn: (payload: components["schemas"]["ChangePasswordRequest"]) =>
      apiFetch<MessageResult>("/v1/admin/settings/change-password", {
        method: "POST",
        body: payload,
      }),
  });
}
