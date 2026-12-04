"use client";

import { Plus, Wallet } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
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
import { WalletCard } from "@/components/ui/wallet-card";
import { useCurrentUser } from "@/features/auth/hooks";
import { DestinationsLockedState } from "@/features/destinations/components/destinations-locked-state";
import { WalletFormModal } from "@/features/destinations/components/wallet-form-modal";
import {
  useAllWalletActivity,
  useWallets,
  type WalletActivityItem,
} from "@/features/destinations/hooks";
import {
  toWalletCardCategory,
  type BackendWalletCategory,
} from "@/features/destinations/schemas";
import { useOnboardingStatus } from "@/features/onboarding/hooks";
import { ApiError } from "@/lib/api/problem-detail";
import { formatKoboToNaira } from "@/lib/money";

function formatShortDate(iso?: string): string {
  if (!iso) {
    return "—";
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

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

export default function WalletsPage() {
  const router = useRouter();
  const meQuery = useCurrentUser();
  const onboardingQuery = useOnboardingStatus();

  const [createOpen, setCreateOpen] = useState(false);
  const [activitySearch, setActivitySearch] = useState("");
  const [directionFilter, setDirectionFilter] = useState<"ALL" | "IN" | "OUT">("ALL");
  const [page, setPage] = useState(0);

  useEffect(() => {
    if (meQuery.isError) {
      router.replace("/login?next=/wallets");
    }
  }, [meQuery.isError, router]);

  const onboarding = onboardingQuery.data;
  const destinationsUnlocked =
    onboarding?.kycStatus === "APPROVED" && Boolean(onboarding?.salaryAccountProvisioned);

  const walletsQuery = useWallets(destinationsUnlocked);
  const activityQuery = useAllWalletActivity(
    {
      direction: directionFilter,
      search: activitySearch,
      page,
      size: 10,
    },
    destinationsUnlocked
  );

  if (meQuery.isLoading || onboardingQuery.isLoading || !meQuery.data) {
    return (
      <div className="min-h-screen bg-white">
        <TopNav portal="customer" userName="Loading..." />
        <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
          <LoadingSkeleton rows={5} label="Loading wallets" />
        </main>
      </div>
    );
  }

  const user = meQuery.data;
  const wallets = walletsQuery.data ?? [];
  const activity = activityQuery.data;
  const activityItems: WalletActivityItem[] = activity?.items ?? [];

  return (
    <div className="min-h-screen bg-white pb-24 md:pb-12">
      <TopNav portal="customer" userName={user.firstName ?? "Account"} />

      <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title="Destinations"
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Destinations" },
          ]}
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
        ) : !destinationsUnlocked ? (
          <DestinationsLockedState
            kycStatus={onboarding?.kycStatus}
            salaryProvisioned={onboarding?.salaryAccountProvisioned}
          />
        ) : (
          <SurfaceFrame className="space-y-6">
            {/* Switcher + Primary Action */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SegmentedTabs
                ariaLabel="Destination type"
                value="wallets"
                onChange={(nextTab) => {
                  if (nextTab === "beneficiary") {
                    router.push("/beneficiaries");
                  }
                }}
                options={[
                  { value: "wallets", label: "Wallets" },
                  { value: "beneficiary", label: "Beneficiary" },
                ]}
              />

              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={() => setCreateOpen(true)}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Create Wallet
              </Button>
            </div>

            {/* Wallets Grid / States */}
            {walletsQuery.isLoading ? (
              <LoadingSkeleton rows={3} label="Loading wallets" />
            ) : walletsQuery.isError ? (
              <ErrorBanner
                message={
                  walletsQuery.error instanceof ApiError
                    ? walletsQuery.error.message
                    : "Unable to load your wallets right now."
                }
                onRetry={() => void walletsQuery.refetch()}
              />
            ) : wallets.length === 0 ? (
              <EmptyState
                icon={<Wallet className="h-5 w-5" aria-hidden="true" />}
                title="No wallets yet"
                description="Create internal PaySplit wallets for rent, emergencies, or personal goals and fund them automatically whenever salary arrives."
                action={
                  <Button
                    type="button"
                    variant="primary"
                    size="md"
                    onClick={() => setCreateOpen(true)}
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Create Your First Wallet
                  </Button>
                }
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {wallets.map((wallet) => (
                  <WalletCard
                    key={wallet.id}
                    id={wallet.id ?? ""}
                    name={wallet.name ?? "Wallet"}
                    category={toWalletCardCategory(
                      (wallet.category ?? "OTHER") as BackendWalletCategory
                    )}
                    balanceMinor={wallet.balanceMinor ?? 0}
                    targetMinor={wallet.targetAmountMinor}
                    createdAtLabel={formatShortDate(wallet.createdAt)}
                    href={`/wallets/${wallet.id}`}
                  />
                ))}
              </div>
            )}

            {/* All Wallet Activity */}
            <Card>
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <CardTitle>All Wallet Activity</CardTitle>

                <div className="flex flex-wrap items-center gap-3">
                  <SearchInput
                    aria-label="Search wallet activity"
                    placeholder="Search"
                    value={activitySearch}
                    onChange={(event) => {
                      setActivitySearch(event.target.value);
                      setPage(0);
                    }}
                    className="w-full sm:w-52"
                  />
                  <SegmentedTabs
                    ariaLabel="Filter wallet activity"
                    value={directionFilter}
                    onChange={(nextDir) => {
                      setDirectionFilter(nextDir);
                      setPage(0);
                    }}
                    options={[
                      { value: "ALL", label: "All" },
                      { value: "IN", label: "Money in" },
                      { value: "OUT", label: "Money out" },
                    ]}
                  />
                </div>
              </CardHeader>

              <CardContent>
                {activityQuery.isLoading ? (
                  <LoadingSkeleton rows={4} label="Loading wallet activity" />
                ) : activityQuery.isError ? (
                  <ErrorBanner
                    message={
                      activityQuery.error instanceof ApiError
                        ? activityQuery.error.message
                        : "Unable to load wallet activity."
                    }
                    onRetry={() => void activityQuery.refetch()}
                  />
                ) : activityItems.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-gray-200 bg-surface-subtle px-4 py-10 text-center">
                    <p className="text-sm font-medium text-black">No wallet activity yet</p>
                    <p className="mt-1 text-xs text-gray-700">
                      Credits from salary splits and funds moved back to your salary account will
                      appear here.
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
                                <TableRow
                                  key={item.entryId}
                                  className="cursor-pointer"
                                  onClick={() => {
                                    if (item.walletId) {
                                      router.push(`/wallets/${item.walletId}`);
                                    }
                                  }}
                                >
                                  <TableCell className="font-mono text-xs text-gray-850">
                                    {item.referenceCode}
                                  </TableCell>
                                  <TableCell className="font-medium text-black">
                                    {item.walletName}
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
                                      {item.walletName}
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

      <WalletFormModal open={createOpen} onClose={() => setCreateOpen(false)} />

      <MobileBottomNav />
    </div>
  );
}
