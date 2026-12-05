"use client";

import { ArrowDownLeft, ArrowUpRight, ChevronRight, Download, FileText, Receipt } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CustomerTopNav } from "@/components/layout/customer-top-nav";
import { PageHeader } from "@/components/layout/page-header";
import { MobileBottomNav } from "@/components/layout/top-nav";
import {
  EmptyState,
  ErrorBanner,
  LoadingSkeleton,
} from "@/components/shared/state-primitives";
import { CategoryBadge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, SurfaceFrame } from "@/components/ui/card";
import { Input, SearchInput } from "@/components/ui/input";
import {
  Pagination,
  ResponsiveDataView,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SegmentedTabs } from "@/components/ui/tabs";
import { useCurrentUser } from "@/features/auth/hooks";
import {
  mapTransactionStatusToBadge,
  TransactionReceiptModal,
} from "@/features/transactions/components/transaction-receipt-modal";
import {
  downloadStatementCsv,
  downloadStatementPdf,
  useTransactions,
  type TransactionFilters,
} from "@/features/transactions/hooks";
import { ApiError } from "@/lib/api/problem-detail";
import { formatKoboToNaira } from "@/lib/money";
import { getErrorMessage, toast } from "@/lib/toast";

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

export default function TransactionsPage() {
  const router = useRouter();
  const meQuery = useCurrentUser();

  const [scope, setScope] = useState<NonNullable<TransactionFilters["scope"]>>("ALL");
  const [search, setSearch] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(0);
  const [selectedTxId, setSelectedTxId] = useState<string | null>(null);
  const [exportingCsv, setExportingCsv] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  useEffect(() => {
    if (meQuery.isError) {
      router.replace("/login?next=/transactions");
    }
  }, [meQuery.isError, router]);

  const txQuery = useTransactions(
    {
      scope,
      search,
      from: fromDate || undefined,
      to: toDate || undefined,
      page,
      size: 10,
    },
    Boolean(meQuery.data)
  );

  if (meQuery.isLoading || !meQuery.data) {
    return (
      <div className="min-h-screen bg-white">
        <CustomerTopNav userName="Loading..." />
        <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
          <LoadingSkeleton rows={5} label="Loading transactions" />
        </main>
      </div>
    );
  }

  const user = meQuery.data;
  const txPage = txQuery.data;
  const items = txPage?.items ?? [];

  const handleExportCsv = async () => {
    setExportingCsv(true);
    try {
      await downloadStatementCsv({
        from: fromDate || undefined,
        to: toDate || undefined,
        scope,
      });
      toast.success({
        title: "CSV statement exported",
        description: "Your transaction statement has been downloaded.",
      });
    } catch (err) {
      toast.error({
        title: "Export failed",
        description: getErrorMessage(err, "Could not export CSV statement."),
      });
    } finally {
      setExportingCsv(false);
    }
  };

  const handleExportPdf = async () => {
    setExportingPdf(true);
    try {
      await downloadStatementPdf({
        from: fromDate || undefined,
        to: toDate || undefined,
        scope,
      });
      toast.success({
        title: "PDF statement exported",
        description: "Your PDF statement has been downloaded.",
      });
    } catch (err) {
      toast.error({
        title: "Export failed",
        description: getErrorMessage(err, "Could not export PDF statement."),
      });
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div className="min-h-screen bg-white pb-24 md:pb-12">
      <CustomerTopNav userName={user.firstName ?? "Account"} />

      <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title="Transactions"
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Transactions" },
          ]}
          actions={
            <>
              <Button
                type="button"
                variant="outline"
                size="md"
                isLoading={exportingPdf}
                onClick={() => void handleExportPdf()}
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                Export PDF
              </Button>
              <Button
                type="button"
                variant="primary"
                size="md"
                isLoading={exportingCsv}
                onClick={() => void handleExportCsv()}
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Export Statement CSV
              </Button>
            </>
          }
        />

        <SurfaceFrame>
          <Card>
            <CardHeader className="space-y-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <CardTitle>Transaction & Splits History</CardTitle>

                <div className="flex flex-wrap items-center gap-3">
                  <SearchInput
                    aria-label="Search transactions"
                    placeholder="Search"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(0);
                    }}
                    className="w-full sm:w-52"
                  />
                  <SegmentedTabs
                    ariaLabel="Filter transactions by scope"
                    value={scope}
                    onChange={(nextScope) => {
                      setScope(nextScope);
                      setPage(0);
                    }}
                    options={[
                      { value: "ALL", label: "All" },
                      { value: "SALARY", label: "Salary" },
                      { value: "WALLET", label: "Wallet" },
                      { value: "BENEFICIARY", label: "Beneficiary" },
                    ]}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-end gap-3 border-t border-gray-100 pt-3 text-xs">
                <div>
                  <label htmlFor="tx-from" className="mb-1 block font-medium text-gray-700">
                    From date
                  </label>
                  <Input
                    id="tx-from"
                    type="date"
                    value={fromDate}
                    onChange={(e) => {
                      setFromDate(e.target.value);
                      setPage(0);
                    }}
                    className="h-9 w-40"
                  />
                </div>
                <div>
                  <label htmlFor="tx-to" className="mb-1 block font-medium text-gray-700">
                    To date
                  </label>
                  <Input
                    id="tx-to"
                    type="date"
                    value={toDate}
                    onChange={(e) => {
                      setToDate(e.target.value);
                      setPage(0);
                    }}
                    className="h-9 w-40"
                  />
                </div>
                {fromDate || toDate || search || scope !== "ALL" ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setFromDate("");
                      setToDate("");
                      setSearch("");
                      setScope("ALL");
                      setPage(0);
                    }}
                  >
                    Clear Filters
                  </Button>
                ) : null}
              </div>
            </CardHeader>

            <CardContent>
              {txQuery.isLoading ? (
                <LoadingSkeleton rows={5} label="Loading ledger transactions" />
              ) : txQuery.isError ? (
                <ErrorBanner
                  message={
                    txQuery.error instanceof ApiError
                      ? txQuery.error.message
                      : "Unable to load transactions right now."
                  }
                  onRetry={() => void txQuery.refetch()}
                />
              ) : items.length === 0 ? (
                <EmptyState
                  icon={<Receipt className="h-5 w-5" aria-hidden="true" />}
                  title="No transactions yet"
                  description="Confirmed salary deposits, automatic wallet allocations, and external beneficiary transfers will appear here."
                />
              ) : (
                <>
                  <ResponsiveDataView
                    desktopTable={
                      <Table>
                        <TableHeader>
                          <TableRow className="hover:bg-transparent">
                            <TableHead>Reference</TableHead>
                            <TableHead>Destination</TableHead>
                            <TableHead>Category</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Amount</TableHead>
                            <TableHead className="text-right">Receipt</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {items.map((item) => {
                            const isPositive = (item.signedAmountMinor ?? 0) >= 0;
                            const isWallet = item.scope === "WALLET";
                            const amountClass = isPositive
                              ? "text-success-text"
                              : isWallet
                                ? "text-brand-700"
                                : "text-danger-text";
                            return (
                              <TableRow
                                key={item.id}
                                className="cursor-pointer"
                                onClick={() => item.id && setSelectedTxId(item.id)}
                              >
                                <TableCell className="font-mono text-xs text-gray-850">
                                  {item.referenceCode}
                                </TableCell>
                                <TableCell>
                                  <div className="flex items-center gap-2.5">
                                    <span
                                      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                                        isPositive
                                          ? "bg-success-bg text-success-text"
                                          : isWallet
                                            ? "bg-brand-50 text-brand-700"
                                            : "bg-danger-bg text-danger-text"
                                      }`}
                                    >
                                      {isPositive ? (
                                        <ArrowDownLeft className="h-3.5 w-3.5" aria-hidden="true" />
                                      ) : (
                                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                                      )}
                                    </span>
                                    <div>
                                      <p className="font-medium text-black">{item.title}</p>
                                      <p className="text-xs text-gray-700">
                                        {item.destinationSubtitle}
                                      </p>
                                    </div>
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <CategoryBadge>{item.category}</CategoryBadge>
                                </TableCell>
                                <TableCell className="text-xs text-gray-700">
                                  {formatDateTime(item.createdAt)}
                                </TableCell>
                                <TableCell>
                                  <StatusBadge
                                    status={mapTransactionStatusToBadge(item.status)}
                                    label={item.status}
                                  />
                                </TableCell>
                                <TableCell
                                  className={`tabular-money text-right font-semibold ${amountClass}`}
                                >
                                  {isPositive ? "+" : ""}
                                  {formatKoboToNaira(item.signedAmountMinor ?? 0, {
                                    currency: item.currencyCode ?? "NGN",
                                  })}
                                </TableCell>
                                <TableCell className="text-right">
                                  <button
                                    type="button"
                                    aria-label={`View receipt ${item.referenceCode}`}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (item.id) {
                                        setSelectedTxId(item.id);
                                      }
                                    }}
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-700 hover:bg-gray-50 hover:text-black focus-visible:outline-2 focus-visible:outline-brand-600"
                                  >
                                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                                  </button>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    }
                    mobileCards={
                      <div className="space-y-3">
                        {items.map((item) => {
                          const isPositive = (item.signedAmountMinor ?? 0) >= 0;
                          const isWallet = item.scope === "WALLET";
                          const amountClass = isPositive
                            ? "text-success-text"
                            : isWallet
                              ? "text-brand-700"
                              : "text-danger-text";
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => item.id && setSelectedTxId(item.id)}
                              className="w-full rounded-xl border border-gray-100 bg-surface-subtle p-4 text-left transition-colors hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-brand-600"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-semibold text-black">
                                    {item.title}
                                  </p>
                                  <p className="mt-0.5 font-mono text-xs text-gray-700">
                                    {item.referenceCode}
                                  </p>
                                </div>
                                <span
                                  className={`tabular-money shrink-0 text-sm font-semibold ${amountClass}`}
                                >
                                  {isPositive ? "+" : ""}
                                  {formatKoboToNaira(item.signedAmountMinor ?? 0, {
                                    currency: item.currencyCode ?? "NGN",
                                  })}
                                </span>
                              </div>
                              <div className="mt-3 flex items-center justify-between text-xs text-gray-700">
                                <span>{formatDateTime(item.createdAt)}</span>
                                <StatusBadge
                                  status={mapTransactionStatusToBadge(item.status)}
                                  label={item.status}
                                />
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    }
                  />

                  <Pagination
                    page={(txPage?.page ?? 0) + 1}
                    totalPages={Math.max(txPage?.totalPages ?? 1, 1)}
                    showingCount={items.length}
                    totalCount={txPage?.totalElements ?? items.length}
                    onPageChange={(nextPage) => setPage(nextPage - 1)}
                  />
                </>
              )}
            </CardContent>
          </Card>
        </SurfaceFrame>
      </main>

      <TransactionReceiptModal
        transactionId={selectedTxId}
        open={Boolean(selectedTxId)}
        onClose={() => setSelectedTxId(null)}
      />

      <MobileBottomNav />
    </div>
  );
}
