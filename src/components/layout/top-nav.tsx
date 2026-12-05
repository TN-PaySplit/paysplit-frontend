"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, GitFork, History, Home, Search, User, Wallet } from "lucide-react";
import { PaySplitLogo } from "@/components/shared/paysplit-logo";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
}

const CUSTOMER_NAV_ITEMS: readonly NavItem[] = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Transactions", href: "/transactions" },
  { label: "Destinations", href: "/wallets" },
  { label: "Split Rules", href: "/split-rules" },
];

const ADMIN_NAV_ITEMS: readonly NavItem[] = [
  { label: "Overview", href: "/admin" },
  { label: "Manage Users", href: "/admin/users" },
  { label: "Transactions", href: "/admin/transactions" },
  { label: "Test Pay-In", href: "/admin/pay-in" },
  { label: "Settings", href: "/admin/settings" },
];

export interface TopNavProps {
  portal: "customer" | "admin";
  userName?: string;
  hasUnreadNotifications?: boolean;
  onSearchClick?: () => void;
  onNotificationClick?: () => void;
  notificationSlot?: React.ReactNode;
  searchSlot?: React.ReactNode;
  profileHref?: string;
}

function isNavActive(pathname: string, href: string): boolean {
  if (href === "/admin") {
    return pathname === "/admin";
  }
  if (href === "/wallets") {
    return pathname.startsWith("/wallets") || pathname.startsWith("/beneficiaries");
  }
  if (href === "/split-rules") {
    return pathname.startsWith("/split-rules") || pathname.startsWith("/split-history");
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function TopNav({
  portal,
  userName = "Account",
  hasUnreadNotifications = false,
  onSearchClick,
  onNotificationClick,
  notificationSlot,
  searchSlot,
  profileHref,
}: TopNavProps) {
  const pathname = usePathname() ?? "";
  const items = portal === "admin" ? ADMIN_NAV_ITEMS : CUSTOMER_NAV_ITEMS;
  const resolvedProfileHref = profileHref ?? (portal === "admin" ? "/admin/settings" : "/settings");

  return (
    <header className="sticky top-0 z-30 border-b border-gray-100 bg-white">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href={portal === "admin" ? "/admin" : "/dashboard"}
          className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-600"
        >
          <PaySplitLogo variant="light" />
        </Link>

        <nav aria-label={`${portal} navigation`} className="hidden h-full items-center gap-7 md:flex">
          {items.map((item) => {
            const active = isNavActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-full items-center text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
                  active ? "font-semibold text-black" : "font-normal text-gray-700 hover:text-black"
                )}
              >
                {item.label}
                {active ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-brand-500"
                  />
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {searchSlot ?? (
            <button
              type="button"
              onClick={onSearchClick}
              aria-label="Search"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-gray-150 bg-white text-gray-700 hover:bg-gray-50 hover:text-black focus-visible:outline-2 focus-visible:outline-brand-600"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          {notificationSlot ?? (
            <button
              type="button"
              onClick={onNotificationClick}
              aria-label={hasUnreadNotifications ? "Notifications (unread)" : "Notifications"}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-gray-150 bg-white text-gray-700 hover:bg-gray-50 hover:text-black focus-visible:outline-2 focus-visible:outline-brand-600"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {hasUnreadNotifications ? (
                <span
                  aria-hidden="true"
                  className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-danger-accent"
                />
              ) : null}
            </button>
          )}

          <Link
            href={resolvedProfileHref}
            aria-label={`Profile settings (${userName})`}
            className="inline-flex h-9 items-center gap-2 rounded-xl border border-gray-150 bg-white px-2.5 text-sm font-medium text-gray-850 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-brand-600"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-50 text-brand-700">
              <User className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span className="hidden max-w-[110px] truncate sm:inline">{userName}</span>
          </Link>
        </div>
      </div>
    </header>
  );
}

const MOBILE_TABS = [
  { label: "Home", href: "/dashboard", Icon: Home },
  { label: "History", href: "/transactions", Icon: History },
  { label: "Wallet", href: "/wallets", Icon: Wallet },
  { label: "Split Rules", href: "/split-rules", Icon: GitFork },
] as const;

export function MobileBottomNav() {
  const pathname = usePathname() ?? "";

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-4 bottom-4 z-30 mx-auto max-w-sm rounded-full border border-gray-150 bg-white/95 px-3 py-1.5 shadow-lg backdrop-blur md:hidden"
    >
      <ul className="grid grid-cols-4 gap-1">
        {MOBILE_TABS.map(({ label, href, Icon }) => {
          const active = isNavActive(pathname, href);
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
  );
}
