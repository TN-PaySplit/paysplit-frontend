"use client";

import {
  ArrowLeft,
  Check,
  Copy,
  Eye,
  EyeOff,
  Landmark,
  PauseCircle,
  Pencil,
  PlayCircle,
  Receipt,
  RefreshCw,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { MobileBottomNav, TopNav } from "@/components/layout/top-nav";
import {
  EmptyState,
  ErrorBanner,
  LoadingSkeleton,
} from "@/components/shared/state-primitives";
import { StatusBadge } from "@/components/ui/badge";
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
import {
  ResponsiveDataView,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCurrentUser } from "@/features/auth/hooks";
import { BeneficiaryFormModal } from "@/features/destinations/components/beneficiary-form-modal";
import { DestinationsLockedState } from "@/features/destinations/components/destinations-locked-state";
import {
  useBeneficiaryDetail,
  useDeleteBeneficiary,
  useUpdateBeneficiary,
} from "@/features/destinations/hooks";
import { useOnboardingStatus } from "@/features/onboarding/hooks";
import { useSplitRulesOverview } from "@/features/splits/hooks";
import { formatBpsToPercent } from "@/features/splits/schemas";
import {
  mapTransactionStatusToBadge,
  TransactionReceiptModal,
} from "@/features/transactions/components/transaction-receipt-modal";
import { useTransactions } from "@/features/transactions/hooks";
import { ApiError } from "@/lib/api/problem-detail";
import { formatKoboToNaira } from "@/lib/money";
import { getErrorMessage, toast } from "@/lib/toast";

function formatPayoutDateTime(iso?: string): string {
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

export default function BeneficiaryDetailPage() {
  const params = useParams<{ id: string }>();
  const beneficiaryId = params.id ?? "";
  const router = useRouter();
  const meQuery = useCurrentUser();
  const onboardingQuery = useOnboardingStatus();

  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [selectedTxId, setSelectedTxId] = useState<string | null>(null);

  useEffect(() => {
    if (meQuery.isError) {
      router.replace(`/login?next=/beneficiaries/${beneficiaryId}`);
    }
  }, [beneficiaryId, meQuery.isError, router]);

  const onboarding = onboardingQuery.data;
  const destinationsUnlocked =
    onboarding?.kycStatus === "APPROVED" && Boolean(onboarding?.salaryAccountProvisioned);

  const detailQuery = useBeneficiaryDetail(beneficiaryId, destinationsUnlocked);
  const rulesQuery = useSplitRulesOverview({}, destinationsUnlocked);
  const beneficiary = detailQuery.data;
  const payoutsQuery = useTransactions(
    {
      scope: "BENEFICIARY",
      search: beneficiary?.accountName ?? "",
      page: 0,
      size: 50,
    },
    destinationsUnlocked && Boolean(beneficiary?.accountName)
  );
  const updateBeneficiary = useUpdateBeneficiary(beneficiaryId);
  const deleteBeneficiary = useDeleteBeneficiary();

  if (meQuery.isLoading || onboardingQuery.isLoading || !meQuery.data) {
    return (
      <div className="min-h-screen bg-white">
        <TopNav portal="customer" userName="Loading..." />
        <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
          <LoadingSkeleton rows={5} label="Loading beneficiary detail" />
        </main>
      </div>
    );
  }

  const user = meQuery.data;

  const linkedRules = (rulesQuery.data?.rules ?? []).filter(
    (rule) => rule.destinationType === "BENEFICIARY" && rule.destinationId === beneficiaryId
  );
  const primaryLinkedRule =
    linkedRules.find((rule) => rule.status === "ACTIVE") ?? linkedRules[0] ?? null;

  const beneficiaryPayouts = (payoutsQuery.data?.items ?? []).filter((tx) => {
    if (tx.direction !== "OUT") {
      return false;
    }
    const sameName =
      (tx.destinationName ?? "").trim().toLowerCase() ===
      (beneficiary?.accountName ?? "").trim().toLowerCase();
    if (!sameName) {
      return false;
    }
    if (beneficiary?.maskedAccountNumber && tx.destinationSubtitle) {
      return tx.destinationSubtitle.includes(beneficiary.maskedAccountNumber);
    }
    return true;
  });

  const totalAllocatedMinor = beneficiaryPayouts
    .filter((tx) => tx.status !== "FAILED" && tx.status !== "REVERSED")
    .reduce((sum, tx) => sum + (tx.amountMinor ?? 0), 0);

  const displayedAccountNumber = revealed
    ? (beneficiary?.accountNumber ?? beneficiary?.maskedAccountNumber ?? "—")
    : (beneficiary?.maskedAccountNumber ?? "—");

  const handleCopyAccount = async () => {
    const raw = beneficiary?.accountNumber;
    if (!raw) {
      return;
    }
    try {
      await navigator.clipboard.writeText(raw);
      setCopied(true);
      toast.success({
        title: "Account number copied",
        description: "Beneficiary account number copied to clipboard.",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error({
        title: "Clipboard unavailable",
        description: "Could not copy account number automatically.",
      });
    }
  };

  const handleTogglePause = async () => {
    if (!beneficiary) {
      return;
    }
    const nextStatus = beneficiary.status === "PAUSED" ? "ACTIVE" : "PAUSED";
    try {
      await updateBeneficiary.mutateAsync({ status: nextStatus });
      toast.success({
        title: nextStatus === "ACTIVE" ? "Beneficiary resumed" : "Beneficiary paused",
        description: `${beneficiary.accountName ?? "Beneficiary"} is now ${nextStatus === "ACTIVE" ? "active" : "paused"}.`,
      });
    } catch (err) {
      toast.error({
        title: "Update failed",
        description: getErrorMessage(err, "Unable to update beneficiary status."),
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!beneficiary?.id) {
      return;
    }
    try {
      await deleteBeneficiary.mutateAsync(beneficiary.id);
      toast.success({
        title: "Beneficiary removed",
        description: `${beneficiary.accountName ?? "Beneficiary"} has been removed.`,
      });
      setDeleteOpen(false);
      router.push("/beneficiaries");
    } catch (err) {
      toast.error({
        title: "Could not remove beneficiary",
        description: getErrorMessage(err, "Unable to remove beneficiary."),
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
            { label: "Destinations", href: "/beneficiaries" },
            { label: beneficiary?.accountName ?? "Beneficiary" },
          ]}
        />

        {!destinationsUnlocked ? (
          <DestinationsLockedState
            kycStatus={onboarding?.kycStatus}
            salaryProvisioned={onboarding?.salaryAccountProvisioned}
          />
        ) : detailQuery.isLoading ? (
          <LoadingSkeleton rows={5} label="Loading beneficiary details" />
        ) : detailQuery.isError || !beneficiary ? (
          <ErrorBanner
            message={
              detailQuery.error instanceof ApiError
                ? detailQuery.error.message
                : "Beneficiary could not be found."
            }
            onRetry={() => void detailQuery.refetch()}
          />
        ) : (
          <SurfaceFrame className="space-y-6">
            {/* Top Back Link + Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/beneficiaries"
                  className="inline-flex items-center gap-2 text-lg font-semibold text-black hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-brand-600"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  {beneficiary.accountName}
                </Link>
                <StatusBadge
                  status={beneficiary.status === "PAUSED" ? "paused" : "active"}
                  label={beneficiary.status === "PAUSED" ? "Paused" : "Active"}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="md"
                  onClick={() => setEditOpen(true)}
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                  Edit
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  isLoading={updateBeneficiary.isPending}
                  onClick={() => void handleTogglePause()}
                >
                  {beneficiary.status === "PAUSED" ? (
                    <>
                      <PlayCircle className="h-4 w-4 text-success-text" aria-hidden="true" />
                      Resume
                    </>
                  ) : (
                    <>
                      <PauseCircle className="h-4 w-4 text-warning-text" aria-hidden="true" />
                      Pause
                    </>
                  )}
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
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Left Summary + Account Details Column */}
              <div className="space-y-4 lg:col-span-4">
                <KpiCard
                  label="Total Allocated"
                  value={formatKoboToNaira(totalAllocatedMinor)}
                  footer="Cumulative salary split"
                />

                <div>
                  <h2 className="mb-2 text-sm font-semibold text-black">Linked Rule</h2>
                  <Card>
                    <CardContent className="space-y-3 p-4">
                      {rulesQuery.isLoading ? (
                        <LoadingSkeleton rows={1} label="Loading linked rule" />
                      ) : primaryLinkedRule ? (
                        <>
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-2">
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
                            {linkedRules.length > 1 ? (
                              <p className="mt-1 text-xs text-gray-700">
                                +{linkedRules.length - 1} more rule
                                {linkedRules.length - 1 === 1 ? "" : "s"} linked
                              </p>
                            ) : null}
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="w-full text-brand-700"
                            asChild
                          >
                            <Link href="/split-rules">
                              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                              Reconfigure Rule
                            </Link>
                          </Button>
                        </>
                      ) : (
                        <>
                          <div>
                            <p className="text-xs text-gray-700">Allocation Method &amp; Value</p>
                            <p className="mt-1 text-base font-semibold text-black">
                              No active split rule linked yet
                            </p>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="w-full text-brand-700"
                            asChild
                          >
                            <Link href="/split-rules">
                              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                              Configure Rule
                            </Link>
                          </Button>
                        </>
                      )}
                    </CardContent>
                  </Card>
                </div>

                <Card>
                  <CardContent className="space-y-4 p-5">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-700">Account Number:</span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            aria-label={
                              revealed ? "Hide account number" : "Reveal account number"
                            }
                            onClick={() => setRevealed((prev) => !prev)}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-gray-700 hover:bg-gray-50 hover:text-black focus-visible:outline-2 focus-visible:outline-brand-600"
                          >
                            {revealed ? (
                              <EyeOff className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <Eye className="h-4 w-4" aria-hidden="true" />
                            )}
                          </button>
                          <button
                            type="button"
                            aria-label="Copy account number"
                            onClick={() => void handleCopyAccount()}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-gray-700 hover:bg-gray-50 hover:text-black focus-visible:outline-2 focus-visible:outline-brand-600"
                          >
                            {copied ? (
                              <Check className="h-4 w-4 text-success-text" aria-hidden="true" />
                            ) : (
                              <Copy className="h-4 w-4" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </div>
                      <p
                        data-testid="beneficiary-account-number"
                        className="tabular-money mt-1 font-mono text-2xl font-bold text-black"
                      >
                        {displayedAccountNumber}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-700">Account Name:</p>
                      <p className="mt-0.5 text-sm font-medium text-black">
                        {beneficiary.accountName}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-700">Bank Name:</p>
                      <p className="mt-0.5 text-sm font-medium text-black">
                        {beneficiary.bankName}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-700">Category</p>
                      <p className="mt-0.5 text-sm font-medium text-black">
                        {beneficiary.category}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-700">Narration:</p>
                      <p className="mt-0.5 text-sm font-medium text-black">
                        {beneficiary.narration || "No payment narration configured"}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Right Transfer History Column */}
              <div className="lg:col-span-8">
                <Card className="h-full">
                  <CardHeader>
                    <CardTitle>Transfer History</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {payoutsQuery.isLoading ? (
                      <LoadingSkeleton rows={4} label="Loading transfer history" />
                    ) : payoutsQuery.isError ? (
                      <ErrorBanner
                        message={
                          payoutsQuery.error instanceof ApiError
                            ? payoutsQuery.error.message
                            : "Unable to load transfer history."
                        }
                        onRetry={() => void payoutsQuery.refetch()}
                      />
                    ) : beneficiaryPayouts.length === 0 ? (
                      <EmptyState
                        icon={<Landmark className="h-5 w-5" aria-hidden="true" />}
                        title="No external payouts yet"
                        description="External Paystack transfer records for this recipient will appear here automatically once a linked salary split executes."
                      />
                    ) : (
                      <ResponsiveDataView
                        desktopTable={
                          <Table>
                            <TableHeader>
                              <TableRow className="hover:bg-transparent">
                                <TableHead>Reference</TableHead>
                                <TableHead>Date</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Amount</TableHead>
                                <TableHead className="text-right">Receipt</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {beneficiaryPayouts.map((tx) => {
                                const badge = mapTransactionStatusToBadge(tx.status);
                                return (
                                  <TableRow key={tx.id}>
                                    <TableCell className="font-mono text-xs text-gray-850">
                                      {tx.referenceCode}
                                    </TableCell>
                                    <TableCell className="text-gray-700">
                                      {formatPayoutDateTime(tx.createdAt)}
                                    </TableCell>
                                    <TableCell>
                                      <StatusBadge status={badge} label={tx.status ?? "Pending"} />
                                    </TableCell>
                                    <TableCell className="tabular-money text-right font-semibold text-black">
                                      {formatKoboToNaira(tx.amountMinor ?? 0, {
                                        currency: tx.currencyCode ?? "NGN",
                                      })}
                                    </TableCell>
                                    <TableCell className="text-right">
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        aria-label={`View receipt for ${tx.referenceCode}`}
                                        onClick={() => setSelectedTxId(tx.id ?? null)}
                                      >
                                        <Receipt className="h-4 w-4" aria-hidden="true" />
                                      </Button>
                                    </TableCell>
                                  </TableRow>
                                );
                              })}
                            </TableBody>
                          </Table>
                        }
                        mobileCards={
                          <div className="space-y-3">
                            {beneficiaryPayouts.map((tx) => {
                              const badge = mapTransactionStatusToBadge(tx.status);
                              return (
                                <div
                                  key={tx.id}
                                  className="rounded-xl border border-gray-100 bg-surface-subtle p-4"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div>
                                      <p className="font-mono text-xs font-medium text-black">
                                        {tx.referenceCode}
                                      </p>
                                      <p className="mt-0.5 text-xs text-gray-700">
                                        {formatPayoutDateTime(tx.createdAt)}
                                      </p>
                                    </div>
                                    <span className="tabular-money text-sm font-semibold text-black">
                                      {formatKoboToNaira(tx.amountMinor ?? 0, {
                                        currency: tx.currencyCode ?? "NGN",
                                      })}
                                    </span>
                                  </div>
                                  <div className="mt-3 flex items-center justify-between">
                                    <StatusBadge status={badge} label={tx.status ?? "Pending"} />
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => setSelectedTxId(tx.id ?? null)}
                                    >
                                      <Receipt className="h-4 w-4" aria-hidden="true" />
                                      Receipt
                                    </Button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        }
                      />
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </SurfaceFrame>
        )}
      </main>

      {beneficiary ? (
        <>
          <BeneficiaryFormModal
            open={editOpen}
            onClose={() => setEditOpen(false)}
            beneficiary={beneficiary}
          />

          <Dialog
            open={deleteOpen}
            onOpenChange={(nextOpen) => (!nextOpen ? setDeleteOpen(false) : undefined)}
          >
            <DialogContent className="max-w-[440px]">
              <DialogHeader>
                <DialogTitle>Remove {beneficiary.accountName}?</DialogTitle>
                <DialogDescription>
                  Removing this beneficiary prevents future split payouts to{" "}
                  {beneficiary.bankName} ({beneficiary.maskedAccountNumber}).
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
                  isLoading={deleteBeneficiary.isPending}
                  onClick={() => void handleConfirmDelete()}
                >
                  Confirm Remove
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <TransactionReceiptModal
            transactionId={selectedTxId}
            open={Boolean(selectedTxId)}
            onClose={() => setSelectedTxId(null)}
          />
        </>
      ) : null}

      <MobileBottomNav />
    </div>
  );
}
