"use client";

import { Info, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatKoboToNaira } from "@/lib/money";
import type { SplitRule, SplitRulesOverview } from "@/features/splits/hooks";

interface SplitAllocationBarProps {
  overview: SplitRulesOverview;
  onRunNowClick?: () => void;
}

const SEGMENT_PALETTE = [
  "#33A7F5",
  "#1FC4E6",
  "#1E293B",
  "#144362",
  "#1E3A8A",
  "#2986C4",
] as const;

function getSegmentColor(rule: SplitRule, index: number): string {
  if (rule.destinationType === "WALLET" && rule.accentColor) {
    return rule.accentColor;
  }
  return SEGMENT_PALETTE[index % SEGMENT_PALETTE.length] ?? "#33A7F5";
}

export function SplitAllocationBar({ overview, onRunNowClick }: SplitAllocationBarProps) {
  const currency = overview.currencyCode ?? "NGN";
  const baseline = overview.salaryBaselineMinor ?? 0;
  const projectedAllocated = overview.projectedAllocatedMinor ?? 0;
  const projectedRemainder = overview.projectedRemainderMinor ?? 0;
  const allocationPct = overview.projectedAllocationPercent ?? 0;
  const unallocatedReady = overview.unallocatedSalaryMinor ?? 0;
  const returnedExcluded = overview.returnedWalletFundsExcludedMinor ?? 0;

  const activeRules = (overview.rules ?? []).filter(
    (rule) => rule.status === "ACTIVE" && (rule.projectedAmountMinor ?? 0) > 0
  );

  const baselineLabel =
    overview.salaryBaselineSource === "LAST_DEPOSIT"
      ? "Latest Confirmed Salary Deposit"
      : "Monthly Salary Baseline";

  return (
    <div className="space-y-4">
      <div className="bg-kpi-gradient rounded-2xl border border-brand-100/80 p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium text-gray-700">{baselineLabel}</p>
            <p className="tabular-money mt-1 text-2xl font-bold tracking-tight text-black sm:text-[28px]">
              {formatKoboToNaira(baseline, { currency })}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 sm:text-right">
            <div>
              <p className="text-xs font-medium text-gray-700">Total Allocated</p>
              <p className="tabular-money mt-0.5 text-base font-bold text-black">
                {formatKoboToNaira(projectedAllocated, { currency })}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-700">Spend Account Remainder</p>
              <p className="tabular-money text-success-text mt-0.5 text-base font-bold">
                {formatKoboToNaira(projectedRemainder, { currency })}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <p className="font-medium text-gray-700">
              Allocation Progress:{" "}
              <span className="font-semibold text-black">{allocationPct}% of Salary</span>
            </p>
            <p className="tabular-money text-gray-700">
              {formatKoboToNaira(projectedRemainder, { currency })} unallocated
            </p>
          </div>

          <div
            role="img"
            aria-label={`Projected salary allocation ${allocationPct}% across ${activeRules.length} active rules`}
            className="flex h-3.5 w-full overflow-hidden rounded-full bg-gray-100"
          >
            {baseline > 0
              ? activeRules.map((rule, idx) => {
                  const amount = rule.projectedAmountMinor ?? 0;
                  const widthPct = Math.max(0, Math.min(100, (amount / baseline) * 100));
                  if (widthPct <= 0) {
                    return null;
                  }
                  return (
                    <div
                      key={rule.id ?? idx}
                      title={`${rule.name ?? "Rule"}: ${formatKoboToNaira(amount, { currency })}`}
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor: getSegmentColor(rule, idx),
                      }}
                      className="h-full transition-all duration-300"
                    />
                  );
                })
              : null}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-gray-800">
            {activeRules.map((rule, idx) => (
              <div key={rule.id ?? idx} className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: getSegmentColor(rule, idx) }}
                />
                <span>{rule.name}</span>
              </div>
            ))}
            <div className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 shrink-0 rounded-full bg-gray-200"
              />
              <span>Spend Balance</span>
            </div>
          </div>
        </div>
      </div>

      {unallocatedReady > 0 || returnedExcluded > 0 ? (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-brand-150 bg-brand-50/70 px-4 py-3.5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5 text-xs text-gray-850 sm:text-sm">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
            <div className="space-y-0.5">
              {unallocatedReady > 0 ? (
                <p>
                  <span className="font-semibold text-black">
                    {formatKoboToNaira(unallocatedReady, { currency })}
                  </span>{" "}
                  in confirmed salary deposits is ready to split with your active rules.
                </p>
              ) : null}
              {returnedExcluded > 0 ? (
                <p className="text-xs text-gray-700">
                  {formatKoboToNaira(returnedExcluded, { currency })} moved back from wallets is
                  held in your Spend Balance and excluded from automatic/manual salary splits.
                </p>
              ) : null}
            </div>
          </div>

          {unallocatedReady > 0 && onRunNowClick ? (
            <Button
              type="button"
              variant="primary"
              size="sm"
              className="shrink-0"
              onClick={onRunNowClick}
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              Run Split Now
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
