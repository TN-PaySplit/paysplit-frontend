"use client";

import { ErrorBanner, LoadingSkeleton } from "@/components/shared/state-primitives";
import { CategoryBadge, StatusBadge, type StatusBadgeVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useSplitExecutionDetail } from "@/features/splits/hooks";
import { formatBpsToPercent } from "@/features/splits/schemas";
import { ApiError } from "@/lib/api/problem-detail";
import { formatKoboToNaira } from "@/lib/money";

interface SplitExecutionDetailModalProps {
  executionId: string | null;
  open: boolean;
  onClose: () => void;
}

export function mapExecutionStatusToBadge(status?: string): StatusBadgeVariant {
  switch (status) {
    case "COMPLETED":
      return "completed";
    case "PARTIALLY_COMPLETED":
      return "partially_completed";
    case "IN_PROGRESS":
    case "PENDING":
      return "pending";
    case "FAILED":
      return "failed";
    default:
      return "draft";
  }
}

export function mapItemStatusToBadge(status?: string): StatusBadgeVariant {
  switch (status) {
    case "COMPLETED":
      return "completed";
    case "PENDING_TRANSFER":
      return "pending";
    case "RETRYING":
      return "retrying";
    case "SKIPPED_INSUFFICIENT_FUNDS":
      return "skipped";
    case "REVERSED":
      return "reversed";
    case "FAILED":
      return "failed";
    default:
      return "draft";
  }
}

function formatDateTime(iso?: string): string {
  if (!iso) {
    return "—";
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  return `${date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })} | ${date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
}

export function SplitExecutionDetailModal({
  executionId,
  open,
  onClose,
}: SplitExecutionDetailModalProps) {
  const detailQuery = useSplitExecutionDetail(executionId, open);
  const detail = detailQuery.data;
  const currency = detail?.currencyCode ?? "NGN";

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => (!nextOpen ? onClose() : undefined)}>
      <DialogContent className="max-h-[90vh] max-w-[640px] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Split Execution Breakdown</DialogTitle>
          <DialogDescription>
            Immutable audit snapshot of rule evaluation, allocations, and external payouts.
          </DialogDescription>
        </DialogHeader>

        {detailQuery.isLoading ? (
          <LoadingSkeleton rows={4} label="Loading split execution details" />
        ) : detailQuery.isError ? (
          <ErrorBanner
            message={
              detailQuery.error instanceof ApiError
                ? detailQuery.error.message
                : "Could not load execution details."
            }
            onRetry={() => void detailQuery.refetch()}
          />
        ) : detail ? (
          <div className="mt-3 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-150 bg-surface-subtle p-4">
              <div>
                <p className="text-xs font-medium text-gray-700">
                  {detail.triggerType === "AUTOMATIC_PAYIN"
                    ? "Automatic Salary Pay-In"
                    : "Manual Run Now"}
                </p>
                <p className="mt-0.5 text-xs text-gray-700">
                  Started {formatDateTime(detail.startedAt)}
                </p>
              </div>
              <StatusBadge
                status={mapExecutionStatusToBadge(detail.status)}
                label={detail.status?.replaceAll("_", " ")}
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-gray-100 bg-white p-3.5">
                <p className="text-xs text-gray-700">Base Deposit</p>
                <p className="tabular-money mt-1 text-sm font-bold text-black">
                  {formatKoboToNaira(detail.baseSalaryMinor ?? 0, { currency })}
                </p>
              </div>
              <div className="rounded-xl border border-gray-100 bg-white p-3.5">
                <p className="text-xs text-gray-700">Total Allocated</p>
                <p className="tabular-money mt-1 text-sm font-bold text-brand-700">
                  {formatKoboToNaira(detail.totalAllocatedMinor ?? 0, { currency })}
                </p>
              </div>
              <div className="rounded-xl border border-gray-100 bg-white p-3.5">
                <p className="text-xs text-gray-700">Remainder</p>
                <p className="tabular-money text-success-text mt-1 text-sm font-bold">
                  {formatKoboToNaira(detail.remainderMinor ?? 0, { currency })}
                </p>
              </div>
            </div>

            {detail.failureReason ? (
              <div className="rounded-xl border border-danger-accent/25 bg-danger-bg px-3.5 py-2.5 text-xs text-danger-text">
                {detail.failureReason}
              </div>
            ) : null}

            <div className="space-y-2.5">
              <p className="text-xs font-semibold tracking-wide text-gray-700 uppercase">
                Evaluated Rules ({(detail.items ?? []).length})
              </p>

              {(detail.items ?? []).map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-gray-100 bg-white p-3.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-brand-50 px-1.5 py-0.5 text-[11px] font-semibold text-brand-700">
                          P{item.priority}
                        </span>
                        <span className="text-sm font-semibold text-black">{item.ruleName}</span>
                        <CategoryBadge>
                          {item.destinationType === "WALLET" ? "Wallet" : "Beneficiary"}
                        </CategoryBadge>
                      </div>
                      <p className="mt-1 text-xs text-gray-700">
                        {item.destinationName} • {item.destinationSubtitle}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="tabular-money text-sm font-bold text-black">
                        {formatKoboToNaira(item.allocatedAmountMinor ?? 0, { currency })}
                      </p>
                      <StatusBadge
                        status={mapItemStatusToBadge(item.status)}
                        label={item.status?.replaceAll("_", " ")}
                      />
                    </div>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-gray-50 pt-2 text-[11px] text-gray-700">
                    <span>
                      Rule:{" "}
                      {item.allocationType === "PERCENTAGE"
                        ? formatBpsToPercent(item.allocationValue)
                        : formatKoboToNaira(item.allocationValue ?? 0, { currency })}{" "}
                      (Requested{" "}
                      {formatKoboToNaira(item.requestedAmountMinor ?? 0, { currency })})
                    </span>
                    {item.transferProviderReference ? (
                      <span className="font-mono">Ref: {item.transferProviderReference}</span>
                    ) : null}
                  </div>

                  {item.skipOrFailureReason ? (
                    <p className="mt-1.5 text-xs text-warning-text">{item.skipOrFailureReason}</p>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        ) : null}

        <DialogFooter className="mt-4 border-t border-gray-100 pt-4">
          <Button type="button" variant="outline" size="md" onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
