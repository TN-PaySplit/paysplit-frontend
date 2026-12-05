"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/client";
import { ApiError } from "@/lib/api/problem-detail";
import { queryKeys } from "@/lib/api/query-keys";
import type { components } from "@/lib/api/schema";

export type NotificationItem = components["schemas"]["NotificationItemDto"];
export type NotificationListResponse = components["schemas"]["NotificationListResponse"];
export type NotificationPreference = components["schemas"]["NotificationPreferenceDto"];
export type UpdateNotificationPreferencesPayload =
  components["schemas"]["UpdateNotificationPreferencesRequest"];

function isNonRetryableClientError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.status === 401 || error.status === 403 || error.status === 404)
  );
}

export function useNotifications(limit = 20, enabled = true) {
  return useQuery({
    queryKey: queryKeys.notifications.list,
    queryFn: () => apiFetch<NotificationListResponse>(`/v1/notifications?limit=${limit}`),
    enabled,
    refetchOnMount: "always",
    retry: (failureCount, error) =>
      isNonRetryableClientError(error) ? false : failureCount < 1,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (notificationId: string) =>
      apiFetch<NotificationItem>(`/v1/notifications/${notificationId}/read`, {
        method: "POST",
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.list });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.summary });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiFetch<Record<string, unknown>>("/v1/notifications/read-all", {
        method: "POST",
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.list });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.summary });
    },
  });
}

export function useNotificationPreferences(enabled = true) {
  return useQuery({
    queryKey: queryKeys.notifications.preferences,
    queryFn: () => apiFetch<NotificationPreference>("/v1/notifications/preferences"),
    enabled,
    retry: (failureCount, error) =>
      isNonRetryableClientError(error) ? false : failureCount < 1,
  });
}

export function useUpdateNotificationPreferences() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateNotificationPreferencesPayload) =>
      apiFetch<NotificationPreference>("/v1/notifications/preferences", {
        method: "PATCH",
        body: payload,
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.notifications.preferences, updated);
    },
  });
}
