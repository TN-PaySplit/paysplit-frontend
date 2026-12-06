"use client";

import { ArrowLeft, ArrowRightLeft, Pencil, RefreshCw, Trash2 } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { MobileBottomNav, TopNav } from "@/components/layout/top-nav";
import { ErrorBanner, LoadingSkeleton } from "@/components/shared/state-primitives";
import { CategoryBadge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  KpiCard,
  SurfaceFrame,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SearchInput } from "@/components/ui/input";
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
import { MoveToSalaryModal } from "@/features/destinations/components/move-to-salary-modal";
import { WalletFormModal } from "@/features/destinations/components/wallet-form-modal";
import {
  useDeleteWallet,
  useWalletActivity,
  useWalletDetail,
  type WalletActivityItem,
} from "@/features/destinations/hooks";
import { type BackendWalletCategory } from "@/features/destinations/schemas";
import { useOnboardingStatus } from "@/features/onboarding/hooks";
import { ApiError } from "@/lib/api/problem-detail";
import { useSplitRulesOverview } from "@/features/splits/hooks";
import { formatBpsToPercent } from "@/features/splits/schemas";
import { formatKoboToNaira } from "@/lib/money";
import { getErrorMessage, toast } from "@/lib/toast";

function formatActivityDateTime(iso?: string): string {
  if (!iso) {
    return "—";
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  const datePart = date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const timePart = date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
  return `${datePart} | ${timePart}`;
}

export default function WalletDetailPage() {
  const params = useParams<{ id: string }>();
  const walletId = params.id ?? "";
  const router = useRouter();
  const meQuery = useCurrentUser();
  const onboardingQuery = useOnboardingStatus();

  const [editOpen, setEditOpen] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [activitySearch, setActivitySearch] = useState("");
  const [directionFilter, setDirectionFilter] = useState<"ALL" | "IN" | "OUT">("ALL");
  const [page, setPage] = useState(0);

  useEffect(() => {
    if (meQuery.isError) {
      router.replace(`/login?next=/wallets/${walletId}`);
    }
  }, [meQuery.isError, router, walletId]);

  const onboarding = onboardingQuery.data;
  const destinationsUnlocked =
    onboarding?.kycStatus === "APPROVED" && Boolean(onboarding?.salaryAccountProvisioned);

  const detailQuery = useWalletDetail(walletId, destinationsUnlocked);
  const rulesQuery = useSplitRulesOverview({}, destinationsUnlocked);
  const activityQuery = useWalletActivity(
    walletId,
    {
      direction: directionFilter,
      search: activitySearch,
      page,
      size: 10,
    },
    destinationsUnlocked
  );
  const deleteWallet = useDeleteWallet();

  if (meQuery.isLoading || onboardingQuery.isLoading || !meQuery.data) {
    return (
      <div className="min-h-screen bg-white">
        <TopNav portal="customer" userName="Loading..." />
        <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
          <LoadingSkeleton rows={5} label="Loading wallet detail" />
        </main>
      </div>
    );
  }

  const user = meQuery.data;
  const wallet = detailQuery.data;
  const activity = activityQuery.data;
  const activityItems: WalletActivityItem[] = activity?.items ?? [];

  const linkedRules = (rulesQuery.data?.rules ?? []).filter(
    (rule) => rule.destinationType === "WALLET" && rule.destinationId === walletId
  );
  const primaryLinkedRule =
    linkedRules.find((rule) => rule.status === "ACTIVE") ?? linkedRules[0] ?? null;

  const handleConfirmDelete = async () => {
    if (!wallet?.id) {
      return;
    }
    try {
      await deleteWallet.mutateAsync(wallet.id);
      toast.success({
        title: "Wallet deleted",
        description: `${wallet.name ?? "Wallet"} has been archived.`,
      });
      setDeleteOpen(false);
      router.push("/wallets");
    } catch (err) {
      toast.error({
        title: "Could not delete wallet",
        description: getErrorMessage(err, "Unable to delete wallet."),
      });
    }
  };

  return (
    <div className="min-h-screen bg-white pb-24 md:pb-12">
      <TopNav portal="customer" userName={user.firstName ?? "Account"} />

      <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title="Destinations"
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Destinations", href: "/wallets" },
            { label: wallet?.name ?? "Wallet" },
          ]}
        />

        {!destinationsUnlocked ? (
          <DestinationsLockedState
            kycStatus={onboarding?.kycStatus}
            salaryProvisioned={onboarding?.salaryAccountProvisioned}
          />
        ) : detailQuery.isLoading ? (
          <LoadingSkeleton rows={5} label="Loading wallet details" />
        ) : detailQuery.isError || !wallet ? (
          <ErrorBanner
            message={
              detailQuery.error instanceof ApiError
                ? detailQuery.error.message
                : "Wallet could not be found."
            }
            onRetry={() => void detailQuery.refetch()}
          />
        ) : (
          <SurfaceFrame className="space-y-6">
            {/* Back link + Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link
                href="/wallets"
                className="inline-flex items-center gap-2 text-lg font-semibold text-black hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-brand-600"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                {wallet.name}
              </Link>

              <div className="flex flex-wrap items-center gap-2.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="md"
                  onClick={() => setEditOpen(true)}
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                  Edit Wallet
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  onClick={() => setDeleteOpen(true)}
                >
                  <Trash2 className="h-4 w-4 text-danger-text" aria-hidden="true" />
                  Delete
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={() => setMoveOpen(true)}
                >
                  <ArrowRightLeft className="h-4 w-4" aria-hidden="true" />
                  Move
                </Button>
              </div>
            </div>

            {/* 4 KPI Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <KpiCard
                label="Available Balance"
                value={formatKoboToNaira(wallet.balanceMinor ?? 0)}
                footer="Available in wallet"
              />
              <KpiCard
                label="Total Allocated"
                value={formatKoboToNaira(wallet.totalAllocatedMinor ?? 0)}
                footer="Cumulative salary split"
              />
              <KpiCard
                label="Total Moved back"
                value={formatKoboToNaira(wallet.totalMovedBackMinor ?? 0)}
                footer="Transferred to main salary"
              />

              <div className="bg-kpi-gradient flex flex-col justify-between rounded-2xl border border-brand-100/70 p-5">
                <span className="text-xs font-medium text-gray-700">Goal Progress Target</span>
                {wallet.targetAmountMinor ? (
                  <div className="mt-4">
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="text-gray-700">
                        Target: {formatKoboToNaira(wallet.targetAmountMinor)}
                      </span>
                      <span className="font-semibold text-black">
                        {wallet.progressPercent ?? 0}%
                      </span>
                    </div>
                    <div className="relative h-4 w-full rounded-full bg-gray-150">
                      <div
                        className="striped-progress relative h-4 rounded-full transition-all"
                        style={{
                          width: `${Math.max(10, Math.min(wallet.progressPercent ?? 0, 100))}%`,
                        }}
                      >
                        <span
                          aria-hidden="true"
                          className="absolute top-1/2 -right-2 h-6 w-6 -translate-y-1/2 rounded-full border-2 border-white bg-gradient-to-br from-gray-100 to-gray-500 shadow"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4">
                    <p className="text-base font-semibold text-black">No Target</p>
                    <p className="mt-1 text-xs text-gray-700">
                      Optional target not configured
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Linked Rule */}
            <div>
              <h2 className="mb-2.5 text-sm font-semibold text-black">Linked Rule</h2>
              <Card>
                <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
                  {rulesQuery.isLoading ? (
                    <div className="w-full">
                      <LoadingSkeleton rows={1} label="Loading linked rule" />
                    </div>
                  ) : primaryLinkedRule ? (
                    <>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-xs text-gray-700">{primaryLinkedRule.name}</p>
                          <StatusBadge
                            status={primaryLinkedRule.status === "PAUSED" ? "paused" : "active"}
                            label={primaryLinkedRule.status === "PAUSED" ? "Paused" : "Active"}
                          />
                        </div>
                        <p className="tabular-money mt-1 text-base font-semibold text-black">
                          {primaryLinkedRule.allocationType === "PERCENTAGE"
                            ? `${formatBpsToPercent(primaryLinkedRule.percentageBps)} of Salary`
                            : `${formatKoboToNaira(primaryLinkedRule.fixedAmountMinor ?? 0)} fixed per cycle`}
                        </p>
                        {primaryLinkedRule.allocationType === "PERCENTAGE" &&
                        primaryLinkedRule.projectedAmountMinor != null ? (
                          <p className="tabular-money mt-0.5 text-xs text-gray-700">
                            Projected: {formatKoboToNaira(primaryLinkedRule.projectedAmountMinor)} per cycle
                          </p>
                        ) : null}
                      </div>
                      <div className="flex flex-wrap items-center gap-4">
                        {linkedRules.length > 1 ? (
                          <span className="text-xs text-gray-700">
                            +{linkedRules.length - 1} more rule
                            {linkedRules.length - 1 === 1 ? "" : "s"} linked
                          </span>
                        ) : null}
                        <Button type="button" variant="outline" size="sm" asChild>
                          <Link href="/split-rules">
                            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                            Reconfigure Rule
                          </Link>
                        </Button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <p className="text-xs text-gray-700">Allocation Method/Value</p>
                        <p className="mt-1 text-base font-semibold text-black">
                          No active split rule linked yet
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-4">
                        <span className="text-xs text-gray-700">Available in Split Rules setup</span>
                        <Button type="button" variant="outline" size="sm" asChild>
                          <Link href="/split-rules">
                            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                            Configure Rule
                          </Link>
                        </Button>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Wallet Transaction History */}
            <Card>
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <CardTitle>Wallet Transaction History</CardTitle>

                <div className="flex flex-wrap items-center gap-3">
                  <SearchInput
                    aria-label="Search wallet transaction history"
                    placeholder="Search"
                    value={activitySearch}
                    onChange={(event) => {
                      setActivitySearch(event.target.value);
                      setPage(0);
                    }}
                    className="w-full sm:w-52"
                  />
                  <SegmentedTabs
                    ariaLabel="Filter wallet history"
                    value={directionFilter}
                    onChange={(nextDir) => {
                      setDirectionFilter(nextDir);
                      setPage(0);
                    }}
                    options={[
                      { value: "ALL", label: "All" },
                      { value: "IN", label: "Allocated" },
                      { value: "OUT", label: "Moved" },
                    ]}
                  />
                </div>
              </CardHeader>

              <CardContent>
                {activityQuery.isLoading ? (
                  <LoadingSkeleton rows={4} label="Loading wallet transaction history" />
                ) : activityQuery.isError ? (
                  <ErrorBanner
                    message={
                      activityQuery.error instanceof ApiError
                        ? activityQuery.error.message
                        : "Unable to load wallet transaction history."
                    }
                    onRetry={() => void activityQuery.refetch()}
                  />
                ) : activityItems.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-gray-200 bg-surface-subtle px-4 py-10 text-center">
                    <p className="text-sm font-medium text-black">
                      No transactions recorded for this wallet
                    </p>
                    <p className="mt-1 text-xs text-gray-700">
                      Every split allocation into this wallet and movement back to salary is
                      recorded immutably here.
                    </p>
                  </div>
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
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {activityItems.map((item) => {
                              const isCredit = item.direction === "CREDIT";
                              return (
                                <TableRow key={item.entryId}>
                                  <TableCell className="font-mono text-xs text-gray-850">
                                    {item.referenceCode}
                                  </TableCell>
                                  <TableCell className="font-medium text-black">
                                    {item.description || item.walletName}
                                  </TableCell>
                                  <TableCell>
                                    <CategoryBadge>
                                      {item.walletCategory?.toLowerCase()}
                                    </CategoryBadge>
                                  </TableCell>
                                  <TableCell className="text-gray-700">
                                    {formatActivityDateTime(item.createdAt)}
                                  </TableCell>
                                  <TableCell>
                                    <StatusBadge status="completed" label={item.status} />
                                  </TableCell>
                                  <TableCell
                                    className={`tabular-money text-right font-semibold ${
                                      isCredit ? "text-success-text" : "text-brand-700"
                                    }`}
                                  >
                                    {isCredit ? "+" : "-"}
                                    {formatKoboToNaira(item.amountMinor ?? 0)}
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      }
                      mobileCards={
                        <div className="space-y-3">
                          {activityItems.map((item) => {
                            const isCredit = item.direction === "CREDIT";
                            return (
                              <div
                                key={item.entryId}
                                className="rounded-xl border border-gray-100 bg-surface-subtle p-4"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <p className="text-sm font-semibold text-black">
                                      {item.description || item.walletName}
                                    </p>
                                    <p className="font-mono text-xs text-gray-700">
                                      {item.referenceCode}
                                    </p>
                                  </div>
                                  <span
                                    className={`tabular-money text-sm font-semibold ${
                                      isCredit ? "text-success-text" : "text-brand-700"
                                    }`}
                                  >
                                    {isCredit ? "+" : "-"}
                                    {formatKoboToNaira(item.amountMinor ?? 0)}
                                  </span>
                                </div>
                                <div className="mt-3 flex items-center justify-between text-xs text-gray-700">
                                  <span>{formatActivityDateTime(item.createdAt)}</span>
                                  <StatusBadge status="completed" label={item.status} />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      }
                    />

                    <Pagination
                      page={(activity?.page ?? 0) + 1}
                      totalPages={Math.max(activity?.totalPages ?? 1, 1)}
                      showingCount={activityItems.length}
                      totalCount={activity?.totalElements ?? activityItems.length}
                      onPageChange={(nextPage) => setPage(nextPage - 1)}
                    />
                  </>
                )}
              </CardContent>
            </Card>
          </SurfaceFrame>
        )}
      </main>

      {wallet ? (
        <>
          <WalletFormModal
            open={editOpen}
            onClose={() => setEditOpen(false)}
            wallet={{
              id: wallet.id ?? walletId,
              name: wallet.name ?? "",
              category: (wallet.category ?? "OTHER") as BackendWalletCategory,
              accentColor: wallet.accentColor ?? "#2689D4",
              targetAmountMinor: wallet.targetAmountMinor,
            }}
          />

          <MoveToSalaryModal
            open={moveOpen}
            onClose={() => setMoveOpen(false)}
            walletId={wallet.id ?? walletId}
            walletName={wallet.name ?? "Wallet"}
            availableBalanceMinor={wallet.balanceMinor ?? 0}
            onMoved={() => {
              void detailQuery.refetch();
              void activityQuery.refetch();
            }}
          />

          <Dialog
            open={deleteOpen}
            onOpenChange={(nextOpen) => (!nextOpen ? setDeleteOpen(false) : undefined)}
          >
            <DialogContent className="max-w-[440px]">
              <DialogHeader>
                <DialogTitle>Delete {wallet.name}?</DialogTitle>
                <DialogDescription>
                  {(wallet.balanceMinor ?? 0) > 0
                    ? `This wallet still holds ${formatKoboToNaira(
                        wallet.balanceMinor ?? 0
                      )}. Move all remaining funds back to your salary account before deleting it.`
                    : "Deleting this wallet archives it from Destinations while keeping historical ledger entries intact."}
                </DialogDescription>
              </DialogHeader>

              <DialogFooter className="mt-5 sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  onClick={() => setDeleteOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="md"
                  isLoading={deleteWallet.isPending}
                  disabled={(wallet.balanceMinor ?? 0) > 0}
                  onClick={() => void handleConfirmDelete()}
                >
                  Confirm Delete
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      ) : null}

      <MobileBottomNav />
    </div>
  );
}
