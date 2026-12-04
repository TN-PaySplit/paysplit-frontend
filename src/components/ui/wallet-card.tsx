import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  HeartPulse,
  Home,
  PiggyBank,
  Plane,
  Receipt,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { formatKoboToNaira } from "@/lib/money";
import { cn } from "@/lib/utils";

export type WalletCategory =
  | "savings"
  | "emergency"
  | "rent"
  | "bills"
  | "education"
  | "travel"
  | "investment"
  | "other";

const CATEGORY_THEMES: Record<
  WalletCategory,
  { surface: string; iconBg: string; label: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  savings: {
    surface: "from-[#ebf9ee] via-[#f6fcf8] to-white border-[#d6f2dc]",
    iconBg: "bg-[#16a34a]",
    label: "Savings",
    Icon: PiggyBank,
  },
  emergency: {
    surface: "from-[#fff0ea] via-[#fff8f5] to-white border-[#fde0d4]",
    iconBg: "bg-[#ff4d2e]",
    label: "Emergency",
    Icon: HeartPulse,
  },
  investment: {
    surface: "from-[#f3edff] via-[#f9f6ff] to-white border-[#e5d8fd]",
    iconBg: "bg-[#8b3dff]",
    label: "Investment",
    Icon: TrendingUp,
  },
  travel: {
    surface: "from-[#ebf9ee] via-[#f6fcf8] to-white border-[#d6f2dc]",
    iconBg: "bg-[#16a34a]",
    label: "Travel",
    Icon: Plane,
  },
  rent: {
    surface: "from-[#ebf6fe] via-[#f6fbff] to-white border-brand-100",
    iconBg: "bg-brand-500",
    label: "Rent",
    Icon: Home,
  },
  bills: {
    surface: "from-[#fff6ec] via-[#fffaf4] to-white border-[#fde4c8]",
    iconBg: "bg-warning-accent",
    label: "Bills",
    Icon: Receipt,
  },
  education: {
    surface: "from-[#ebf6fe] via-[#f6fbff] to-white border-brand-100",
    iconBg: "bg-brand-700",
    label: "Education",
    Icon: BookOpen,
  },
  other: {
    surface: "from-gray-50 via-surface-subtle to-white border-gray-150",
    iconBg: "bg-gray-850",
    label: "Other",
    Icon: Wallet,
  },
};

export interface WalletCardProps {
  id: string;
  name: string;
  category: WalletCategory;
  balanceMinor: number;
  targetMinor?: number | null;
  createdAtLabel: string;
  href?: string;
  className?: string;
}

export function WalletCard({
  id,
  name,
  category,
  balanceMinor,
  targetMinor,
  createdAtLabel,
  href,
  className,
}: WalletCardProps) {
  const theme = CATEGORY_THEMES[category] ?? CATEGORY_THEMES.other;
  const Icon = theme.Icon;
  const hasTarget = typeof targetMinor === "number" && targetMinor > 0;
  const progressPct = hasTarget
    ? Math.min(100, Math.max(0, Math.round((balanceMinor / targetMinor) * 100)))
    : 0;

  return (
    <article
      className={cn(
        "flex flex-col justify-between rounded-2xl border bg-gradient-to-b p-5",
        theme.surface,
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={cn(
              "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white",
              theme.iconBg
            )}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-black">{name}</h3>
            <p className="text-xs text-gray-600">{theme.label}</p>
          </div>
        </div>
        <p className="tabular-money text-lg font-bold text-black">
          {formatKoboToNaira(balanceMinor, { showDecimals: false })}
        </p>
      </div>

      {hasTarget ? (
        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="text-gray-700">
              Target: <span className="tabular-money font-medium">{formatKoboToNaira(targetMinor, { showDecimals: false })}</span>
            </span>
            <span className="tabular-money font-semibold text-black">{progressPct}%</span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${name} savings target progress`}
            className="relative h-3 w-full overflow-hidden rounded-full bg-gray-150"
          >
            <div
              className="h-full rounded-full bg-gray-850 transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      ) : (
        <p className="mt-5 text-xs text-gray-600">No savings target configured</p>
      )}

      <div className="mt-5 flex items-center justify-between border-t border-dashed border-gray-200 pt-3 text-xs">
        <span className="text-gray-600">Created: {createdAtLabel}</span>
        <Link
          href={href ?? `/wallets/${id}`}
          className="inline-flex items-center gap-1 font-medium text-black hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-brand-600"
        >
          View wallet
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
