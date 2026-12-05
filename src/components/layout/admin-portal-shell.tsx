"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Activity, Bell, Coins, History, LayoutDashboard, Search, Settings, Users } from "lucide-react";
import { TopNav } from "@/components/layout/top-nav";
import { ErrorBanner, LoadingSkeleton } from "@/components/shared/state-primitives";
import { useCurrentAdmin, type UserProfile } from "@/features/auth/hooks";
import { ApiError } from "@/lib/api/problem-detail";
import { cn } from "@/lib/utils";

const ADMIN_MOBILE_TABS = [
  { label: "Overview", href: "/admin", Icon: LayoutDashboard },
  { label: "Users", href: "/admin/users", Icon: Users },
  { label: "Ledger", href: "/admin/transactions", Icon: History },
  { label: "Pay-In", href: "/admin/pay-in", Icon: Coins },
  { label: "Settings", href: "/admin/settings", Icon: Settings },
] as const;

function isAdminTabActive(pathname: string, href: string): boolean {
  if (href === "/admin") {
    return pathname === "/admin";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

interface AdminPortalShellProps {
  children: (admin: UserProfile) => React.ReactNode;
}

export function AdminPortalShell({ children }: AdminPortalShellProps) {
  const router = useRouter();
  const pathname = usePathname() ?? "";
  const { data: admin, isLoading, error, refetch } = useCurrentAdmin();

  React.useEffect(() => {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
      router.replace("/admin/login");
    }
  }, [error, router]);

  const searchLink = (
    <Link
      href="/admin/users"
      aria-label="Search platform users"
      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-gray-150 bg-white text-gray-700 hover:bg-gray-50 hover:text-black focus-visible:outline-2 focus-visible:outline-brand-600"
    >
      <Search className="h-4 w-4" aria-hidden="true" />
    </Link>
  );

  const opsBellLink = (
    <Link
      href="/admin/settings#operations"
      aria-label="System & webhook operations status"
      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-gray-150 bg-white text-gray-700 hover:bg-gray-50 hover:text-black focus-visible:outline-2 focus-visible:outline-brand-600"
    >
      <Bell className="h-4 w-4" aria-hidden="true" />
    </Link>
  );

  if (isLoading || (error instanceof ApiError && (error.status === 401 || error.status === 403))) {
    return (
      <div className="min-h-screen bg-white">
        <TopNav
          portal="admin"
          userName="Admin"
          searchSlot={searchLink}
          notificationSlot={opsBellLink}
        />
        <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
          <LoadingSkeleton rows={5} label="Loading PaySplit Admin Console" />
        </main>
      </div>
    );
  }

  if (error || !admin) {
    return (
      <div className="min-h-screen bg-white">
        <TopNav
          portal="admin"
          userName="Admin"
          searchSlot={searchLink}
          notificationSlot={opsBellLink}
        />
        <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
          <ErrorBanner
            title="Unable to load admin console"
            message={error instanceof Error ? error.message : "Failed to load admin profile"}
            onRetry={() => refetch()}
          />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white pb-24 md:pb-12">
      <TopNav
        portal="admin"
        userName={admin.firstName ?? "Admin"}
        searchSlot={searchLink}
        notificationSlot={opsBellLink}
        profileHref="/admin/settings"
      />

      <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center gap-2 text-xs text-gray-700 md:hidden">
          <Activity className="h-3.5 w-3.5 text-brand-700" aria-hidden="true" />
          <span>Isolated Admin Console</span>
        </div>
        {children(admin)}
      </main>

      <nav
        aria-label="Admin mobile navigation"
        className="fixed inset-x-3 bottom-4 z-30 mx-auto max-w-md rounded-full border border-gray-150 bg-white/95 px-2 py-1.5 shadow-lg backdrop-blur md:hidden"
      >
        <ul className="grid grid-cols-5 gap-1">
          {ADMIN_MOBILE_TABS.map(({ label, href, Icon }) => {
            const active = isAdminTabActive(pathname, href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex flex-col items-center justify-center rounded-full py-1.5 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-brand-600",
                    active ? "bg-brand-50 text-brand-700" : "text-gray-700 hover:text-black"
                  )}
                >
                  <Icon className="mb-0.5 h-4 w-4" aria-hidden="true" />
                  <span>{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
