"use client";

import { GitFork, History, Pause, Pencil, Play, Plus, Trash2, Wallet } from "lucide-react";
import Link from "next/link";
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
import { SplitAllocationBar } from "@/features/splits/components/split-allocation-bar";
import { SplitRuleFormModal } from "@/features/splits/components/split-rule-form-modal";
import {
  useDeleteSplitRule,
  useSplitRulesOverview,
  useToggleSplitRuleStatus,
  type SplitRule,
} from "@/features/splits/hooks";
import { formatBpsToPercent } from "@/features/splits/schemas";
import { ApiError } from "@/lib/api/problem-detail";
import { formatKoboToNaira } from "@/lib/money";

function formatRuleDate(iso?: string): string {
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

export default function SplitRulesPage() {
  const router = useRouter();
  const meQuery = useCurrentUser();
  const onboardingQuery = useOnboardingStatus();

  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "PAUSED">("ALL");
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<SplitRule | null>(null);
  const [deletingRule, setDeletingRule] = useState<SplitRule | null>(null);
  const [runNowOpen, setRunNowOpen] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (meQuery.isError) {
      router.replace("/login?next=/split-rules");
    }
  }, [meQuery.isError, router]);

  const onboarding = onboardingQuery.data;
  const unlocked =
    onboarding?.kycStatus === "APPROVED" && Boolean(onboarding?.salaryAccountProvisioned);

  const overviewQuery = useSplitRulesOverview(
    { status: statusFilter, search },
    unlocked
  );
  const toggleStatusMutation = useToggleSplitRuleStatus();
  const deleteMutation = useDeleteSplitRule();

  if (meQuery.isLoading || onboardingQuery.isLoading || !meQuery.data) {
    return (
      <div className="min-h-screen bg-white">
        <TopNav portal="customer" userName="Loading..." />
        <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
          <LoadingSkeleton rows={5} label="Loading split rules" />
        </main>
      </div>
    );
  }

  const user = meQuery.data;
  const overview = overviewQuery.data;
  const currency = overview?.currencyCode ?? "NGN";
  const rules = overview?.rules ?? [];
  const destinations = overview?.availableDestinations ?? [];
  const hasDestinations = destinations.length > 0;
  const hasAnyRules = (overview?.totalRuleCount ?? 0) > 0;

  const handleToggleRule = async (rule: SplitRule) => {
    if (!rule.id) {
      return;
    }
    const nextStatus = rule.status === "ACTIVE" ? "PAUSED" : "ACTIVE";
    setActionFeedback(null);
    try {
      await toggleStatusMutation.mutateAsync({ ruleId: rule.id, status: nextStatus });
      setActionFeedback(
        `${rule.name} is now ${nextStatus === "ACTIVE" ? "active" : "paused"}.`
      );
    } catch {
      // Mutation error banner renders below.
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingRule?.id) {
      return;
    }
    setActionFeedback(null);
    try {
      await deleteMutation.mutateAsync(deletingRule.id);
      setActionFeedback(`Deleted split rule "${deletingRule.name}".`);
      setDeletingRule(null);
    } catch {
      // Mutation error renders in confirm dialog.
    }
  };

  return (
    <div className="min-h-screen bg-white pb-24 md:pb-12">
      <TopNav portal="customer" userName={user.firstName ?? "Account"} />

      <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title="Split Rules"
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Split Rules" },
          ]}
          actions={
            unlocked ? (
              <>
                <Button variant="outline" size="md" asChild>
                  <Link href="/split-history">
                    <History className="h-4 w-4" aria-hidden="true" />
                    Split History
                  </Link>
                </Button>
                <Button
                  type="button"
                  variant="brandOutline"
                  size="md"
                  onClick={() => setRunNowOpen(true)}
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  Run Split Now
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  disabled={!hasDestinations}
                  onClick={() => {
                    setEditingRule(null);
                    setFormOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add New Rule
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
        ) : overviewQuery.isLoading ? (
          <LoadingSkeleton rows={5} label="Loading your split rules" />
        ) : overviewQuery.isError || !overview ? (
          <ErrorBanner
            message={
              overviewQuery.error instanceof ApiError
                ? overviewQuery.error.message
                : "Unable to load split rules right now."
            }
            onRetry={() => void overviewQuery.refetch()}
          />
        ) : (
          <SurfaceFrame className="space-y-6">
            {actionFeedback ? (
              <div
                role="status"
                className="rounded-xl border border-success-accent/30 bg-success-bg px-4 py-2.5 text-sm font-medium text-success-text"
              >
                {actionFeedback}
              </div>
            ) : null}

            {toggleStatusMutation.isError ? (
              <ErrorBanner
                message={
                  toggleStatusMutation.error instanceof ApiError
                    ? toggleStatusMutation.error.message
                    : "Unable to update split rule status."
                }
              />
            ) : null}

            <SplitAllocationBar
              overview={overview}
              onRunNowClick={() => setRunNowOpen(true)}
            />

            <Card>
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <CardTitle>All Salary Rules</CardTitle>

                <div className="flex flex-wrap items-center gap-3">
                  <SearchInput
                    aria-label="Search split rules"
                    placeholder="Search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    className="w-full sm:w-52"
                  />
                  <SegmentedTabs
                    ariaLabel="Filter split rules by status"
                    value={statusFilter}
                    onChange={setStatusFilter}
                    options={[
                      { value: "ALL", label: "All" },
                      { value: "ACTIVE", label: "Active" },
                      { value: "PAUSED", label: "Paused" },
                    ]}
                  />
                </div>
              </CardHeader>

              <CardContent>
                {!hasDestinations ? (
                  <EmptyState
                    icon={<Wallet className="h-5 w-5" aria-hidden="true" />}
                    title="Add a wallet or beneficiary first"
                    description="Create at least one PaySplit wallet or bank beneficiary before configuring automatic salary split rules."
                    action={
                      <Button variant="primary" size="md" asChild>
                        <Link href="/wallets">Go to Destinations</Link>
                      </Button>
                    }
                  />
                ) : !hasAnyRules ? (
                  <EmptyState
                    icon={<GitFork className="h-5 w-5" aria-hidden="true" />}
                    title="No split rules configured"
                    description="Set up priority-ordered percentage or fixed rules so every confirmed salary deposit routes automatically."
                    action={
                      <Button
                        type="button"
                        variant="primary"
                        size="md"
                        onClick={() => {
                          setEditingRule(null);
                          setFormOpen(true);
                        }}
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        Add Your First Rule
                      </Button>
                    }
                  />
                ) : rules.length === 0 ? (
                  <EmptyState
                    icon={<GitFork className="h-5 w-5" aria-hidden="true" />}
                    title="No matching split rules"
                    description="Try clearing your search or switching the status filter."
                    action={
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSearch("");
                          setStatusFilter("ALL");
                        }}
                      >
                        Reset Filters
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
                              <TableHead>Priority</TableHead>
                              <TableHead>Rule Name</TableHead>
                              <TableHead>Destination</TableHead>
                              <TableHead>Method</TableHead>
                              <TableHead>Status</TableHead>
                              <TableHead>Date Created</TableHead>
                              <TableHead className="text-right">Allocated This Month</TableHead>
                              <TableHead className="text-right">Action</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {rules.map((rule) => {
                              const isActive = rule.status === "ACTIVE";
                              const methodLabel =
                                rule.allocationType === "PERCENTAGE"
                                  ? formatBpsToPercent(rule.percentageBps)
                                  : formatKoboToNaira(rule.fixedAmountMinor ?? 0, { currency });
                              return (
                                <TableRow key={rule.id}>
                                  <TableCell>
                                    <span className="inline-flex h-6 min-w-7 items-center justify-center rounded-md bg-brand-50 px-2 text-xs font-semibold text-brand-700">
                                      P{rule.priority}
                                    </span>
                                  </TableCell>
                                  <TableCell className="font-medium text-black">
                                    {rule.name}
                                  </TableCell>
                                  <TableCell>
                                    <div className="flex flex-col">
                                      <span className="font-medium text-black">
                                        {rule.destinationName}
                                      </span>
                                      <span className="text-xs text-gray-700">
                                        {rule.destinationSubtitle}
                                      </span>
                                    </div>
                                  </TableCell>
                                  <TableCell className="tabular-money font-medium text-black">
                                    {methodLabel}
                                  </TableCell>
                                  <TableCell>
                                    <StatusBadge
                                      status={isActive ? "active" : "paused"}
                                      label={isActive ? "Active" : "Paused"}
                                    />
                                  </TableCell>
                                  <TableCell className="text-xs text-gray-700">
                                    {formatRuleDate(rule.createdAt)}
                                  </TableCell>
                                  <TableCell className="tabular-money text-right font-semibold text-black">
                                    {formatKoboToNaira(rule.allocatedThisMonthMinor ?? 0, {
                                      currency,
                                    })}
                                  </TableCell>
                                  <TableCell>
                                    <div className="flex items-center justify-end gap-1">
                                      <button
                                        type="button"
                                        aria-label={
                                          isActive
                                            ? `Pause rule ${rule.name}`
                                            : `Resume rule ${rule.name}`
                                        }
                                        onClick={() => void handleToggleRule(rule)}
                                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-700 hover:bg-gray-50 hover:text-black focus-visible:outline-2 focus-visible:outline-brand-600"
                                      >
                                        {isActive ? (
                                          <Pause className="h-4 w-4" aria-hidden="true" />
                                        ) : (
                                          <Play className="h-4 w-4" aria-hidden="true" />
                                        )}
                                      </button>
                                      <button
                                        type="button"
                                        aria-label={`Edit rule ${rule.name}`}
                                        onClick={() => {
                                          setEditingRule(rule);
                                          setFormOpen(true);
                                        }}
                                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-700 hover:bg-gray-50 hover:text-black focus-visible:outline-2 focus-visible:outline-brand-600"
                                      >
                                        <Pencil className="h-4 w-4" aria-hidden="true" />
                                      </button>
                                      <button
                                        type="button"
                                        aria-label={`Delete rule ${rule.name}`}
                                        onClick={() => setDeletingRule(rule)}
                                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-danger-text hover:bg-danger-bg focus-visible:outline-2 focus-visible:outline-brand-600"
                                      >
                                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                                      </button>
                                    </div>
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      }
                      mobileCards={
                        <div className="space-y-3">
                          {rules.map((rule) => {
                            const isActive = rule.status === "ACTIVE";
                            const methodLabel =
                              rule.allocationType === "PERCENTAGE"
                                ? formatBpsToPercent(rule.percentageBps)
                                : formatKoboToNaira(rule.fixedAmountMinor ?? 0, { currency });
                            return (
                              <div
                                key={rule.id}
                                className="rounded-xl border border-gray-100 bg-surface-subtle p-4"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <span className="rounded bg-brand-50 px-1.5 py-0.5 text-[11px] font-semibold text-brand-700">
                                        P{rule.priority}
                                      </span>
                                      <p className="text-sm font-semibold text-black">{rule.name}</p>
                                    </div>
                                    <p className="mt-1 text-xs text-gray-700">
                                      {rule.destinationName} • {rule.destinationSubtitle}
                                    </p>
                                  </div>
                                  <StatusBadge
                                    status={isActive ? "active" : "paused"}
                                    label={isActive ? "Active" : "Paused"}
                                  />
                                </div>

                                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3 text-xs">
                                  <div className="flex items-center gap-2">
                                    <CategoryBadge>{methodLabel}</CategoryBadge>
                                    <span className="tabular-money text-gray-700">
                                      Month:{" "}
                                      <strong className="text-black">
                                        {formatKoboToNaira(rule.allocatedThisMonthMinor ?? 0, {
                                          currency,
                                        })}
                                      </strong>
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-1">
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={() => void handleToggleRule(rule)}
                                    >
                                      {isActive ? "Pause" : "Resume"}
                                    </Button>
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={() => {
                                        setEditingRule(rule);
                                        setFormOpen(true);
                                      }}
                                    >
                                      Edit
                                    </Button>
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      className="text-danger-text"
                                      onClick={() => setDeletingRule(rule)}
                                    >
                                      Delete
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      }
                    />
                    <p className="mt-4 text-xs text-gray-700">
                      Showing {rules.length} of {overview.totalRuleCount ?? rules.length} rule(s)
                    </p>
                  </>
                )}
              </CardContent>
            </Card>
          </SurfaceFrame>
        )}
      </main>

      <SplitRuleFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingRule(null);
        }}
        rule={editingRule}
        availableDestinations={destinations}
        existingRules={rules}
        salaryBaselineMinor={overview?.salaryBaselineMinor ?? 0}
        totalActivePercentageBps={overview?.totalActivePercentageBps ?? 0}
        currencyCode={currency}
        onSwitchToRule={(existing) => setEditingRule(existing)}
      />

      <RunNowModal open={runNowOpen} onClose={() => setRunNowOpen(false)} />

      <Dialog
        open={Boolean(deletingRule)}
        onOpenChange={(nextOpen) => (!nextOpen ? setDeletingRule(null) : undefined)}
      >
        <DialogContent className="max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Delete Split Rule</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{" "}
              <strong className="text-black">{deletingRule?.name}</strong>? Historical split
              executions will remain intact in your Split History.
            </DialogDescription>
          </DialogHeader>

          {deleteMutation.isError ? (
            <div
              role="alert"
              className="rounded-xl border border-danger-accent/25 bg-danger-bg px-3.5 py-2.5 text-sm text-danger-text"
            >
              {deleteMutation.error instanceof ApiError
                ? deleteMutation.error.message
                : "Could not delete split rule."}
            </div>
          ) : null}

          <DialogFooter className="mt-4 sm:justify-between">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => setDeletingRule(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="md"
              isLoading={deleteMutation.isPending}
              onClick={() => void handleConfirmDelete()}
            >
              Delete Rule
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <MobileBottomNav />
    </div>
  );
}
