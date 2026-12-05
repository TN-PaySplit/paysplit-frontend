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
import { useCurrentUser } from "@/features/auth/hooks";
import { BeneficiaryFormModal } from "@/features/destinations/components/beneficiary-form-modal";
import { DestinationsLockedState } from "@/features/destinations/components/destinations-locked-state";
import {
  useBeneficiaryDetail,
  useDeleteBeneficiary,
  useUpdateBeneficiary,
} from "@/features/destinations/hooks";
import { useOnboardingStatus } from "@/features/onboarding/hooks";
import { ApiError } from "@/lib/api/problem-detail";
import { formatKoboToNaira } from "@/lib/money";
import { getErrorMessage, toast } from "@/lib/toast";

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

  useEffect(() => {
    if (meQuery.isError) {
      router.replace(`/login?next=/beneficiaries/${beneficiaryId}`);
    }
  }, [beneficiaryId, meQuery.isError, router]);

  const onboarding = onboardingQuery.data;
  const destinationsUnlocked =
    onboarding?.kycStatus === "APPROVED" && Boolean(onboarding?.salaryAccountProvisioned);

  const detailQuery = useBeneficiaryDetail(beneficiaryId, destinationsUnlocked);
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
  const beneficiary = detailQuery.data;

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
                  value={formatKoboToNaira(0)}
                  footer="Cumulative salary split"
                />

                <div>
                  <h2 className="mb-2 text-sm font-semibold text-black">Linked Rule</h2>
                  <Card>
                    <CardContent className="space-y-3 p-4">
                      <div>
                        <p className="text-xs text-gray-700">Allocation Method & Value</p>
                        <p className="mt-1 text-base font-semibold text-black">
                          No active split rule linked yet
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="w-full text-brand-700"
                        disabled
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        Reconfigure Rule
                      </Button>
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
                    <EmptyState
                      icon={<Landmark className="h-5 w-5" aria-hidden="true" />}
                      title="No external payouts yet"
                      description="External Paystack transfer records for this recipient will appear here automatically once a linked salary split executes."
                    />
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
        </>
      ) : null}

      <MobileBottomNav />
    </div>
  );
}
