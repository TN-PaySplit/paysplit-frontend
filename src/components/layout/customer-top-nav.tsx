"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { TopNav } from "@/components/layout/top-nav";
import { NotificationsBellButton } from "@/features/notifications/components/notifications-popover";

export function CustomerTopNav({ userName }: { userName?: string }) {
  return (
    <TopNav
      portal="customer"
      userName={userName}
      searchSlot={
        <Link
          href="/transactions"
          aria-label="Search transactions"
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-gray-150 bg-white text-gray-700 hover:bg-gray-50 hover:text-black focus-visible:outline-2 focus-visible:outline-brand-600"
        >
          <Search className="h-4 w-4" aria-hidden="true" />
        </Link>
      }
      notificationSlot={<NotificationsBellButton />}
    />
  );
}
