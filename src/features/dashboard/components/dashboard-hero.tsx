"use client";

import { Bell, ChevronRight, Download, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { NotificationItem } from "@/features/notifications/hooks";

interface DashboardHeroProps {
  firstName: string;
  notifications: NotificationItem[];
  onExportClick: () => void;
  exporting?: boolean;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) {
    return "Good Morning";
  }
  if (hour < 17) {
    return "Good Afternoon";
  }
  return "Good Evening";
}

function formatTodayHeading(): string {
  return new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function DashboardHero({
  firstName,
  notifications,
  onExportClick,
  exporting = false,
}: DashboardHeroProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const currentNotif = notifications[activeIndex] ?? notifications[0];

  return (
    <section
      aria-label="Dashboard header"
      className="bg-paysplit-hero mb-6 rounded-[24px] px-5 py-6 text-white sm:px-8 sm:py-7"
    >
      <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
        {/* Left Greeting */}
        <div className="lg:col-span-5">
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-[32px]">
            {getGreeting()}, {firstName}!
          </h1>
          <p className="mt-1.5 text-sm text-brand-150">{formatTodayHeading()}</p>
        </div>

        {/* Center Notification Stack */}
        <div className="lg:col-span-4">
          <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-white">
                <Bell className="h-3.5 w-3.5 text-brand-300" aria-hidden="true" />
                Notification
              </span>
              {currentNotif?.actionUrl ? (
                <Link
                  href={currentNotif.actionUrl}
                  className="inline-flex items-center gap-0.5 font-medium text-brand-200 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
                >
                  View
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              ) : (
                <Link
                  href="/transactions"
                  className="inline-flex items-center gap-0.5 font-medium text-brand-200 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
                >
                  View
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
            </div>

            <p className="mt-2.5 line-clamp-2 text-sm text-white/95">
              {currentNotif
                ? currentNotif.message
                : "Salary deposits and automatic split updates will appear here as they happen."}
            </p>

            {notifications.length > 1 ? (
              <div className="mt-2 flex items-center justify-center gap-1">
                {notifications.slice(0, 4).map((item, idx) => (
                  <button
                    key={item.id ?? idx}
                    type="button"
                    aria-label={`Show notification ${idx + 1}`}
                    onClick={() => setActiveIndex(idx)}
                    className="inline-flex h-6 min-w-6 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-white"
                  >
                    <span
                      aria-hidden="true"
                      className={`h-1.5 rounded-full transition-all ${
                        idx === activeIndex ? "w-5 bg-brand-400" : "w-2 bg-white/40"
                      }`}
                    />
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex flex-wrap items-center gap-3 lg:col-span-3 lg:justify-end">
          <Button
            type="button"
            variant="darkOutline"
            size="md"
            isLoading={exporting}
            onClick={onExportClick}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export
          </Button>
          <Button variant="primary" size="md" asChild>
            <Link href="/wallets">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create Wallet
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
