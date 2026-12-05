"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatKoboToNaira } from "@/lib/money";

interface SalaryPartitionDonutProps {
  salaryBaselineMinor: number;
  projectedWalletAllocationMinor: number;
  projectedBeneficiaryAllocationMinor: number;
  projectedRemainderMinor: number;
  projectedAllocationPercent: number;
  currencyCode?: string;
}

export function SalaryPartitionDonut({
  salaryBaselineMinor,
  projectedWalletAllocationMinor,
  projectedBeneficiaryAllocationMinor,
  projectedRemainderMinor,
  projectedAllocationPercent,
  currencyCode = "NGN",
}: SalaryPartitionDonutProps) {
  const radius = 56;
  const circumference = 2 * Math.PI * radius;

  const walletShare =
    salaryBaselineMinor > 0 ? projectedWalletAllocationMinor / salaryBaselineMinor : 0;
  const benShare =
    salaryBaselineMinor > 0 ? projectedBeneficiaryAllocationMinor / salaryBaselineMinor : 0;

  const walletLen = Math.max(0, Math.min(circumference, walletShare * circumference));
  const benLen = Math.max(
    0,
    Math.min(circumference - walletLen, benShare * circumference)
  );
  const leftPct = Math.max(0, 100 - projectedAllocationPercent);

  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Salary Partition</CardTitle>
        <Link
          href="/split-rules"
          className="inline-flex items-center gap-0.5 text-xs font-semibold text-brand-700 hover:underline focus-visible:outline-2 focus-visible:outline-brand-600"
        >
          See rules
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between">
        <div className="relative mx-auto my-2 flex h-44 w-44 items-center justify-center">
          <svg
            viewBox="0 0 140 140"
            className="h-full w-full -rotate-90"
            role="img"
            aria-label={`Salary partition: ${projectedAllocationPercent}% allocated, ${leftPct}% remaining`}
          >
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke="#EBEBEB"
              strokeWidth="12"
            />
            {walletLen > 0 ? (
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke="#33A7F5"
                strokeWidth="12"
                strokeDasharray={`${walletLen} ${circumference}`}
                strokeLinecap="round"
              />
            ) : null}
            {benLen > 0 ? (
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke="#111827"
                strokeWidth="12"
                strokeDasharray={`${benLen} ${circumference}`}
                strokeDashoffset={-walletLen}
                strokeLinecap="round"
              />
            ) : null}
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[11px] font-medium text-gray-700">Salary Remaining</span>
            <span className="tabular-money mt-0.5 text-lg font-bold text-black">
              {formatKoboToNaira(projectedRemainderMinor, { currency: currencyCode })}
            </span>
            <span className="text-success-text mt-0.5 text-xs font-semibold">
              {leftPct}% Left
            </span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-gray-100 pt-4">
          <Link
            href="/wallets"
            className="group rounded-xl border border-gray-100 bg-surface-subtle p-3 transition-colors hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-brand-600"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs text-gray-700">
                <span className="bg-brand-500 h-2 w-2 rounded-full" aria-hidden="true" />
                Wallets
              </span>
              <ChevronRight className="h-3.5 w-3.5 text-gray-500 group-hover:text-black" />
            </div>
            <p className="tabular-money mt-1 text-sm font-bold text-black">
              {formatKoboToNaira(projectedWalletAllocationMinor, { currency: currencyCode })}
            </p>
          </Link>

          <Link
            href="/beneficiaries"
            className="group rounded-xl border border-gray-100 bg-surface-subtle p-3 transition-colors hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-brand-600"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs text-gray-700">
                <span className="h-2 w-2 rounded-full bg-black" aria-hidden="true" />
                Beneficiaries
              </span>
              <ChevronRight className="h-3.5 w-3.5 text-gray-500 group-hover:text-black" />
            </div>
            <p className="tabular-money mt-1 text-sm font-bold text-black">
              {formatKoboToNaira(projectedBeneficiaryAllocationMinor, {
                currency: currencyCode,
              })}
            </p>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
