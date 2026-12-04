"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/client";
import { ApiError } from "@/lib/api/problem-detail";
import { queryKeys } from "@/lib/api/query-keys";
import type { components } from "@/lib/api/schema";

export type UserProfile = components["schemas"]["UserProfileResponse"];
export type RegisterResult = components["schemas"]["RegisterResponse"];
export type MessageResult = components["schemas"]["MessageResponse"];

export function useCurrentUser() {
  return useQuery({
    queryKey: queryKeys.auth.me,
    queryFn: () => apiFetch<UserProfile>("/v1/auth/me"),
    retry: (failureCount, error) => {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        return false;
      }
      return failureCount < 1;
    },
  });
}

export function useCurrentAdmin() {
  return useQuery({
    queryKey: ["admin", "me"] as const,
    queryFn: () => apiFetch<UserProfile>("/v1/admin/me"),
    retry: (failureCount, error) => {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        return false;
      }
      return failureCount < 1;
    },
  });
}

export function useRegister() {
  return useMutation({
    mutationFn: (payload: components["schemas"]["RegisterRequest"]) =>
      apiFetch<RegisterResult>("/api/auth/register", {
        method: "POST",
        body: payload,
      }),
  });
}

export function useVerifyEmail() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: components["schemas"]["VerifyEmailRequest"]) =>
      apiFetch<{ user: UserProfile }>("/api/auth/verify-email", {
        method: "POST",
        body: payload,
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.auth.me, data.user);
    },
  });
}

export function useResendVerification() {
  return useMutation({
    mutationFn: (payload: components["schemas"]["ResendVerificationRequest"]) =>
      apiFetch<MessageResult>("/api/auth/resend-verification", {
        method: "POST",
        body: payload,
      }),
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: components["schemas"]["LoginRequest"]) =>
      apiFetch<{ user: UserProfile }>("/api/auth/login", {
        method: "POST",
        body: payload,
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.auth.me, data.user);
    },
  });
}

export function useAdminLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: components["schemas"]["LoginRequest"]) =>
      apiFetch<{ user: UserProfile }>("/api/admin/auth/login", {
        method: "POST",
        body: payload,
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(["admin", "me"], data.user);
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiFetch<MessageResult>("/api/auth/logout", { method: "POST" }),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: queryKeys.auth.me });
    },
  });
}

export function useAdminLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiFetch<MessageResult>("/api/admin/auth/logout", { method: "POST" }),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ["admin", "me"] });
    },
  });
}

export function useForgotPassword(portal: "customer" | "admin" = "customer") {
  const endpoint =
    portal === "admin" ? "/api/admin/auth/forgot-password" : "/api/auth/forgot-password";
  return useMutation({
    mutationFn: (payload: components["schemas"]["ForgotPasswordRequest"]) =>
      apiFetch<MessageResult>(endpoint, { method: "POST", body: payload }),
  });
}

export function useResetPassword(portal: "customer" | "admin" = "customer") {
  const endpoint =
    portal === "admin" ? "/api/admin/auth/reset-password" : "/api/auth/reset-password";
  return useMutation({
    mutationFn: (payload: components["schemas"]["ResetPasswordRequest"]) =>
      apiFetch<MessageResult>(endpoint, { method: "POST", body: payload }),
  });
}
