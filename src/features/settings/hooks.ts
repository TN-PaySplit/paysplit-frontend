"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/client";
import { ApiError, parseProblemDetail } from "@/lib/api/problem-detail";
import { queryKeys } from "@/lib/api/query-keys";
import type { components } from "@/lib/api/schema";

export type ProfileSettings = components["schemas"]["ProfileSettingsResponse"];
export type UpdateProfilePayload = components["schemas"]["UpdateProfileSettingsRequest"];
export type ChangePasswordPayload = components["schemas"]["ChangePasswordRequest"];

export function useProfileSettings(enabled = true) {
  return useQuery({
    queryKey: queryKeys.profile.detail,
    queryFn: () => apiFetch<ProfileSettings>("/v1/profile"),
    enabled,
    retry: (failureCount, error) =>
      error instanceof ApiError &&
      (error.status === 401 || error.status === 403 || error.status === 404)
        ? false
        : failureCount < 1,
  });
}

export function useUpdateProfileSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateProfilePayload) =>
      apiFetch<ProfileSettings>("/v1/profile", {
        method: "PATCH",
        body: payload,
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.profile.detail, updated);
      void queryClient.invalidateQueries({ queryKey: queryKeys.auth.me });
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (payload: ChangePasswordPayload) =>
      apiFetch<components["schemas"]["MessageResponse"]>("/v1/profile/change-password", {
        method: "POST",
        body: payload,
      }),
  });
}

export async function downloadUserDataExport(): Promise<void> {
  const response = await fetch("/api/proxy/v1/profile/export", {
    method: "GET",
    credentials: "same-origin",
  });
  if (!response.ok) {
    const problem = await parseProblemDetail(response);
    throw new ApiError(problem);
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "paysplit-user-data.json";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
