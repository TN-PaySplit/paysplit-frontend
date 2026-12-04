"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/client";
import { ApiError } from "@/lib/api/problem-detail";
import { queryKeys } from "@/lib/api/query-keys";
import type { components } from "@/lib/api/schema";

export type OnboardingStatus = components["schemas"]["OnboardingStatusResponse"];
export type KycSummary = components["schemas"]["KycSummaryResponse"];
export type LivenessCompletion = components["schemas"]["LivenessCompletionResponse"];
export type SalaryAccountView = components["schemas"]["SalaryAccountViewResponse"];
export type SalaryAccountSummary = components["schemas"]["SalaryAccountSummary"];

function isAuthError(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 401 || error.status === 403);
}

export function useOnboardingStatus() {
  return useQuery({
    queryKey: queryKeys.onboarding.status,
    queryFn: () => apiFetch<OnboardingStatus>("/v1/onboarding/status"),
    retry: (failureCount, error) => (isAuthError(error) ? false : failureCount < 1),
  });
}

export function useKycStatus() {
  return useQuery({
    queryKey: queryKeys.kyc.status,
    queryFn: () => apiFetch<KycSummary>("/v1/kyc/status"),
    retry: (failureCount, error) => (isAuthError(error) ? false : failureCount < 1),
  });
}

export function useSalaryAccount() {
  return useQuery({
    queryKey: queryKeys.account.salary,
    queryFn: () => apiFetch<SalaryAccountView>("/v1/salary-account"),
    retry: (failureCount, error) => (isAuthError(error) ? false : failureCount < 1),
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: components["schemas"]["UpdateProfileRequest"]) =>
      apiFetch<OnboardingStatus>("/v1/onboarding/profile", {
        method: "PUT",
        body: payload,
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.onboarding.status, data);
      void queryClient.invalidateQueries({ queryKey: queryKeys.auth.me });
    },
  });
}

export function useVerifyIdentity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: components["schemas"]["VerifyIdentityRequest"]) =>
      apiFetch<KycSummary>("/v1/kyc/verify-identity", {
        method: "POST",
        body: payload,
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.kyc.status, data);
      void queryClient.invalidateQueries({ queryKey: queryKeys.onboarding.status });
      void queryClient.invalidateQueries({ queryKey: queryKeys.auth.me });
    },
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.onboarding.status });
      void queryClient.invalidateQueries({ queryKey: queryKeys.auth.me });
    },
  });
}

export function useSubmitLiveness() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: components["schemas"]["SubmitLivenessRequest"]) =>
      apiFetch<LivenessCompletion>("/v1/kyc/liveness", {
        method: "POST",
        body: payload,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.kyc.status });
      void queryClient.invalidateQueries({ queryKey: queryKeys.onboarding.status });
      void queryClient.invalidateQueries({ queryKey: queryKeys.auth.me });
      void queryClient.invalidateQueries({ queryKey: queryKeys.account.salary });
    },
  });
}

export function useProvisionSalaryAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiFetch<SalaryAccountSummary>("/v1/salary-account/provision", {
        method: "POST",
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.account.salary });
      void queryClient.invalidateQueries({ queryKey: queryKeys.onboarding.status });
    },
  });
}

export function useUpdateSalarySchedule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: components["schemas"]["UpdateSalaryScheduleRequest"]) =>
      apiFetch<SalaryAccountView>("/v1/salary-account/schedule", {
        method: "PUT",
        body: payload,
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.account.salary, data);
      void queryClient.invalidateQueries({ queryKey: queryKeys.onboarding.status });
    },
  });
}
