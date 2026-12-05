"use client";

import { Download } from "lucide-react";
import { useState } from "react";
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
import {
  downloadReceiptPdf,
  useTransactionReceipt,
} from "@/features/transactions/hooks";
import { ApiError } from "@/lib/api/problem-detail";
import { formatKoboToNaira } from "@/lib/money";

interface TransactionReceiptModalProps {
  transactionId: string | null;
  open: boolean;
  onClose: () => void;
}

export function mapTransactionStatusToBadge(status?: string): StatusBadgeVariant {
  switch (status) {
    case "COMPLETED":
    case "SUCCESS":
      return "completed";
    case "PENDING":
      return "pending";
    case "RETRYING":
      return "retrying";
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

export function TransactionReceiptModal({
  transactionId,
  open,
  onClose,
}: TransactionReceiptModalProps) {
  const receiptQuery = useTransactionReceipt(transactionId, open);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const receipt = receiptQuery.data;
  const currency = receipt?.currencyCode ?? "NGN";

  const handleDownloadPdf = async () => {
    if (!receipt?.id) {
      return;
    }
    setDownloading(true);
    setDownloadError(null);
    try {
      await downloadReceiptPdf(receipt.id, receipt.referenceCode);
    } catch (err) {
      setDownloadError(
        err instanceof ApiError ? err.message : "Could not download PDF receipt."
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => (!nextOpen ? onClose() : undefined)}>
      <DialogContent className="max-h-[90vh] max-w-[560px] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Transaction Receipt</DialogTitle>
          <DialogDescription>
            Ledger-backed transaction summary and double-entry posting breakdown.
          </DialogDescription>
        </DialogHeader>

        {receiptQuery.isLoading ? (
          <LoadingSkeleton rows={4} label="Loading receipt" />
        ) : receiptQuery.isError ? (
          <ErrorBanner
            message={
              receiptQuery.error instanceof ApiError
                ? receiptQuery.error.message
                : "Could not load transaction receipt."
            }
            onRetry={() => void receiptQuery.refetch()}
          />
        ) : receipt ? (
          <div className="mt-3 space-y-4">
            <div className="bg-kpi-gradient rounded-2xl border border-brand-100 p-4 text-center">
              <p className="text-xs font-medium text-gray-700">{receipt.title}</p>
              <p
                className={`tabular-money mt-1 text-2xl font-bold ${
                  (receipt.signedAmountMinor ?? 0) >= 0
                    ? "text-success-text"
                    : "text-black"
                }`}
              >
                {(receipt.signedAmountMinor ?? 0) > 0 ? "+" : ""}
                {formatKoboToNaira(receipt.signedAmountMinor ?? 0, { currency })}
              </p>
              <div className="mt-2 flex items-center justify-center gap-2">
                <StatusBadge
                  status={mapTransactionStatusToBadge(receipt.status)}
                  label={receipt.status}
                />
                <CategoryBadge>{receipt.category}</CategoryBadge>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-3 rounded-xl border border-gray-100 bg-surface-subtle p-4 text-xs">
              <div>
                <dt className="text-gray-700">Reference</dt>
                <dd className="mt-0.5 font-mono font-semibold text-black">
                  {receipt.referenceCode}
                </dd>
              </div>
              <div>
                <dt className="text-gray-700">Date</dt>
                <dd className="mt-0.5 font-medium text-black">
                  {formatDateTime(receipt.createdAt)}
                </dd>
              </div>
              <div>
                <dt className="text-gray-700">Destination</dt>
                <dd className="mt-0.5 font-medium text-black">{receipt.destinationName}</dd>
              </div>
              <div>
                <dt className="text-gray-700">Details</dt>
                <dd className="mt-0.5 text-gray-800">{receipt.destinationSubtitle}</dd>
              </div>
              <div>
                <dt className="text-gray-700">Fee</dt>
                <dd className="tabular-money mt-0.5 font-medium text-black">
                  {formatKoboToNaira(receipt.feeMinor ?? 0, { currency })}
                </dd>
              </div>
              <div>
                <dt className="text-gray-700">Provider Ref</dt>
                <dd className="mt-0.5 font-mono text-gray-800">
                  {receipt.providerReference ?? "Internal Ledger"}
                </dd>
              </div>
            </dl>

            <div>
              <p className="mb-2 text-xs font-semibold tracking-wide text-gray-700 uppercase">
                Double-Entry Ledger Postings
              </p>
              <div className="divide-y divide-gray-100 rounded-xl border border-gray-100 bg-white">
                {(receipt.ledgerEntries ?? []).map((line, idx) => (
                  <div
                    key={`${line.accountType}-${idx}`}
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-medium text-black">{line.accountLabel}</p>
                      <p className="text-[11px] text-gray-700">{line.direction}</p>
                    </div>
                    <span className="tabular-money font-semibold text-black">
                      {formatKoboToNaira(line.amountMinor ?? 0, {
                        currency: line.currencyCode ?? currency,
                      })}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {downloadError ? (
              <div
                role="alert"
                className="rounded-xl border border-danger-accent/25 bg-danger-bg px-3.5 py-2 text-xs text-danger-text"
              >
                {downloadError}
              </div>
            ) : null}
          </div>
        ) : null}

        <DialogFooter className="mt-4 border-t border-gray-100 pt-4 sm:justify-between">
          <Button type="button" variant="outline" size="md" onClick={onClose}>
            Close
          </Button>
          {receipt?.id ? (
            <Button
              type="button"
              variant="primary"
              size="md"
              isLoading={downloading}
              onClick={() => void handleDownloadPdf()}
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download PDF Receipt
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
