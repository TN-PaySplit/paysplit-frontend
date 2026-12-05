"use client";

import { ChevronRight, GitFork, History, Play } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { MobileBottomNav, TopNav } from "@/components/layout/top-nav";
import {
  EmptyState,
  ErrorBanner,
  LoadingSkeleton,
} from "@/components/shared/state-primitives";
import { CategoryBadge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, SurfaceFrame } from "@/components/ui/card";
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
import { DestinationsLockedState } from "@/features/destinations/components/destinations-locked-state";
import { useOnboardingStatus } from "@/features/onboarding/hooks";
import { RunNowModal } from "@/features/splits/components/run-now-modal";
import {
  mapExecutionStatusToBadge,
  SplitExecutionDetailModal,
} from "@/features/splits/components/split-execution-detail-modal";
import { useSplitHistory, type SplitHistoryFilters } from "@/features/splits/hooks";
import { ApiError } from "@/lib/api/problem-detail";
import { formatKoboToNaira } from "@/lib/money";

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

function SplitHistoryInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryExecutionId = searchParams.get("execution");

  const meQuery = useCurrentUser();
  const onboardingQuery = useOnboardingStatus();

  const [statusFilter, setStatusFilter] =
    useState<NonNullable<SplitHistoryFilters["status"]>>("ALL");
  const [page, setPage] = useState(0);
  const [selectedExecutionId, setSelectedExecutionId] = useState<string | null>(null);
  const [runNowOpen, setRunNowOpen] = useState(false);

  useEffect(() => {
    if (meQuery.isError) {
      router.replace("/login?next=/split-history");
    }
  }, [meQuery.isError, router]);

  const activeExecutionId = selectedExecutionId ?? queryExecutionId;

  const onboarding = onboardingQuery.data;
  const unlocked =
    onboarding?.kycStatus === "APPROVED" && Boolean(onboarding?.salaryAccountProvisioned);

  const historyQuery = useSplitHistory({ status: statusFilter, page, size: 10 }, unlocked);

  if (meQuery.isLoading || onboardingQuery.isLoading || !meQuery.data) {
    return (
      <div className="min-h-screen bg-white">
        <TopNav portal="customer" userName="Loading..." />
        <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
          <LoadingSkeleton rows={5} label="Loading split history" />
        </main>
      </div>
    );
  }

  const user = meQuery.data;
  const history = historyQuery.data;
  const executions = history?.items ?? [];

  const handleCloseDetail = () => {
    setSelectedExecutionId(null);
    if (queryExecutionId) {
      router.replace("/split-history");
    }
  };

  return (
    <div className="min-h-screen bg-white pb-24 md:pb-12">
      <TopNav portal="customer" userName={user.firstName ?? "Account"} />

      <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title="Split History"
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Split Rules", href: "/split-rules" },
            { label: "Split History" },
          ]}
          actions={
            unlocked ? (
              <>
                <Button variant="outline" size="md" asChild>
                  <Link href="/split-rules">
                    <GitFork className="h-4 w-4" aria-hidden="true" />
                    Manage Split Rules
                  </Link>
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={() => setRunNowOpen(true)}
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  Run Split Now
                </Button>
              </>
            ) : null
          }
        />

        {onboardingQuery.isError ? (
          <ErrorBanner
            message={
              onboardingQuery.error instanceof ApiError
                ? onboardingQuery.error.message
                : "Could not load onboarding status."
            }
            onRetry={() => void onboardingQuery.refetch()}
          />
        ) : !unlocked ? (
          <DestinationsLockedState
            kycStatus={onboarding?.kycStatus}
            salaryProvisioned={onboarding?.salaryAccountProvisioned}
          />
        ) : (
          <SurfaceFrame>
            <Card>
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <CardTitle>Execution Log</CardTitle>

                <SegmentedTabs
                  ariaLabel="Filter split executions by status"
                  value={statusFilter}
                  onChange={(nextStatus) => {
                    setStatusFilter(nextStatus);
                    setPage(0);
                  }}
                  options={[
                    { value: "ALL", label: "All" },
                    { value: "COMPLETED", label: "Completed" },
                    { value: "IN_PROGRESS", label: "In Progress" },
                    { value: "PARTIALLY_COMPLETED", label: "Partial" },
                    { value: "FAILED", label: "Failed" },
                  ]}
                />
              </CardHeader>

              <CardContent>
                {historyQuery.isLoading ? (
                  <LoadingSkeleton rows={4} label="Loading split executions" />
                ) : historyQuery.isError ? (
                  <ErrorBanner
                    message={
                      historyQuery.error instanceof ApiError
                        ? historyQuery.error.message
                        : "Unable to load split execution history."
                    }
                    onRetry={() => void historyQuery.refetch()}
                  />
                ) : executions.length === 0 ? (
                  <EmptyState
                    icon={<History className="h-5 w-5" aria-hidden="true" />}
                    title="No split executions yet"
                    description="Automatic salary pay-ins and manual Run Now executions will appear here with full per-rule breakdowns."
                    action={
                      <Button variant="primary" size="md" asChild>
                        <Link href="/split-rules">Review Split Rules</Link>
                      </Button>
                    }
                  />
                ) : (
                  <>
                    <ResponsiveDataView
                      desktopTable={
                        <Table>
                          <TableHeader>
                            <TableRow className="hover:bg-transparent">
                              <TableHead>Date</TableHead>
                              <TableHead>Trigger</TableHead>
                              <TableHead>Base Salary</TableHead>
                              <TableHead>Total Allocated</TableHead>
                              <TableHead>Remainder</TableHead>
                              <TableHead>Rules</TableHead>
                              <TableHead>Status</TableHead>
                              <TableHead className="text-right">Details</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {executions.map((exec) => {
                              const currency = exec.currencyCode ?? "NGN";
                              const isAuto = exec.triggerType === "AUTOMATIC_PAYIN";
                              return (
                                <TableRow
                                  key={exec.id}
                                  className="cursor-pointer"
                                  onClick={() => exec.id && setSelectedExecutionId(exec.id)}
                                >
                                  <TableCell className="text-xs text-gray-700">
                                    {formatDateTime(exec.startedAt)}
                                  </TableCell>
                                  <TableCell>
                                    <CategoryBadge>
                                      {isAuto ? "Automatic Pay-In" : "Manual Run Now"}
                                    </CategoryBadge>
                                  </TableCell>
                                  <TableCell className="tabular-money font-medium text-black">
                                    {formatKoboToNaira(exec.baseSalaryMinor ?? 0, { currency })}
                                  </TableCell>
                                  <TableCell className="tabular-money font-semibold text-brand-700">
                                    {formatKoboToNaira(exec.totalAllocatedMinor ?? 0, { currency })}
                                  </TableCell>
                                  <TableCell className="tabular-money text-success-text font-medium">
                                    {formatKoboToNaira(exec.remainderMinor ?? 0, { currency })}
                                  </TableCell>
                                  <TableCell className="text-xs text-gray-700">
                                    {exec.completedCount ?? 0}/{exec.itemCount ?? 0} completed
                                    {(exec.skippedCount ?? 0) > 0
                                      ? ` • ${exec.skippedCount} skipped`
                                      : ""}
                                  </TableCell>
                                  <TableCell>
                                    <StatusBadge
                                      status={mapExecutionStatusToBadge(exec.status)}
                                      label={exec.status?.replaceAll("_", " ")}
                                    />
                                  </TableCell>
                                  <TableCell className="text-right">
                                    <button
                                      type="button"
                                      aria-label={`Inspect split execution ${exec.id}`}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        if (exec.id) {
                                          setSelectedExecutionId(exec.id);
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
                          {executions.map((exec) => {
                            const currency = exec.currencyCode ?? "NGN";
                            const isAuto = exec.triggerType === "AUTOMATIC_PAYIN";
                            return (
                              <button
                                key={exec.id}
                                type="button"
                                onClick={() => exec.id && setSelectedExecutionId(exec.id)}
                                className="w-full rounded-xl border border-gray-100 bg-surface-subtle p-4 text-left transition-colors hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-brand-600"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <CategoryBadge>
                                      {isAuto ? "Automatic Pay-In" : "Manual Run Now"}
                                    </CategoryBadge>
                                    <p className="mt-1.5 text-xs text-gray-700">
                                      {formatDateTime(exec.startedAt)}
                                    </p>
                                  </div>
                                  <StatusBadge
                                    status={mapExecutionStatusToBadge(exec.status)}
                                    label={exec.status?.replaceAll("_", " ")}
                                  />
                                </div>

                                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-gray-100 pt-3 text-xs">
                                  <div>
                                    <span className="text-gray-700">Allocated</span>
                                    <p className="tabular-money font-bold text-black">
                                      {formatKoboToNaira(exec.totalAllocatedMinor ?? 0, {
                                        currency,
                                      })}
                                    </p>
                                  </div>
                                  <div className="text-right">
                                    <span className="text-gray-700">Remainder</span>
                                    <p className="tabular-money text-success-text font-semibold">
                                      {formatKoboToNaira(exec.remainderMinor ?? 0, { currency })}
                                    </p>
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      }
                    />

                    <Pagination
                      page={(history?.page ?? 0) + 1}
                      totalPages={Math.max(history?.totalPages ?? 1, 1)}
                      showingCount={executions.length}
                      totalCount={history?.totalElements ?? executions.length}
                      entityLabel="split executions"
                      onPageChange={(nextPage) => setPage(nextPage - 1)}
                    />
                  </>
                )}
              </CardContent>
            </Card>
          </SurfaceFrame>
        )}
      </main>

      <SplitExecutionDetailModal
        executionId={activeExecutionId}
        open={Boolean(activeExecutionId)}
        onClose={handleCloseDetail}
      />

      <RunNowModal
        open={runNowOpen}
        onClose={() => setRunNowOpen(false)}
        onCompleted={(exec) => {
          if (exec.id) {
            setSelectedExecutionId(exec.id);
          }
        }}
      />

      <MobileBottomNav />
    </div>
  );
}

export default function SplitHistoryPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white">
          <TopNav portal="customer" userName="Loading..." />
          <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
            <LoadingSkeleton rows={5} label="Loading split history" />
          </main>
        </div>
      }
    >
      <SplitHistoryInner />
    </Suspense>
  );
}
