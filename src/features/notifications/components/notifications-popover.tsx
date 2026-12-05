"use client";

import { Bell, CheckCheck, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from "@/features/notifications/hooks";

function formatRelativeTime(iso?: string): string {
  if (!iso) {
    return "";
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function NotificationsBellButton({ enabled = true }: { enabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const notificationsQuery = useNotifications(20, enabled);
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const unreadCount = notificationsQuery.data?.unreadCount ?? 0;
  const items = notificationsQuery.data?.items ?? [];

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          void notificationsQuery.refetch();
        }}
        aria-label={
          unreadCount > 0 ? `Notifications (${unreadCount} unread)` : "Notifications"
        }
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-gray-150 bg-white text-gray-700 hover:bg-gray-50 hover:text-black focus-visible:outline-2 focus-visible:outline-brand-600"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {unreadCount > 0 ? (
          <span
            aria-hidden="true"
            className="bg-danger-accent absolute top-2 right-2 h-2 w-2 rounded-full"
          />
        ) : null}
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85vh] max-w-[480px] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center justify-between gap-2 pr-6">
              <div>
                <DialogTitle>Notifications</DialogTitle>
                <DialogDescription>
                  {unreadCount > 0
                    ? `${unreadCount} unread update${unreadCount === 1 ? "" : "s"}`
                    : "You are all caught up"}
                </DialogDescription>
              </div>
              {unreadCount > 0 ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  isLoading={markAllRead.isPending}
                  onClick={() => markAllRead.mutate()}
                >
                  <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Mark all read
                </Button>
              ) : null}
            </div>
          </DialogHeader>

          <div className="mt-3 space-y-2.5">
            {items.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-200 bg-surface-subtle px-4 py-10 text-center">
                <p className="text-sm font-medium text-black">No notifications yet</p>
                <p className="mt-1 text-xs text-gray-700">
                  Salary deposit confirmations, split run summaries, and transfer alerts appear
                  here.
                </p>
              </div>
            ) : (
              items.map((item) => (
                <div
                  key={item.id}
                  className={`rounded-xl border p-3.5 transition-colors ${
                    item.read
                      ? "border-gray-100 bg-white"
                      : "border-brand-150 bg-brand-50/50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-black">{item.title}</p>
                    <span className="shrink-0 text-[11px] text-gray-700">
                      {formatRelativeTime(item.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-gray-800">{item.message}</p>
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    {item.actionUrl ? (
                      <Link
                        href={item.actionUrl}
                        onClick={() => {
                          if (!item.read && item.id) {
                            markRead.mutate(item.id);
                          }
                          setOpen(false);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline focus-visible:outline-2 focus-visible:outline-brand-600"
                      >
                        View details
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    ) : (
                      <span />
                    )}
                    {!item.read && item.id ? (
                      <button
                        type="button"
                        onClick={() => markRead.mutate(item.id!)}
                        className="text-xs font-medium text-gray-700 hover:text-black focus-visible:outline-2 focus-visible:outline-brand-600"
                      >
                        Mark read
                      </button>
                    ) : null}
                  </div>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
