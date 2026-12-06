"use client";

import { Eye, Landmark, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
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
import { BeneficiaryFormModal } from "@/features/destinations/components/beneficiary-form-modal";
import { DestinationsLockedState } from "@/features/destinations/components/destinations-locked-state";
import {
  useBeneficiaries,
  useDeleteBeneficiary,
  type BeneficiarySummary,
} from "@/features/destinations/hooks";
import { useOnboardingStatus } from "@/features/onboarding/hooks";
import { ApiError } from "@/lib/api/problem-detail";
import { getErrorMessage, toast } from "@/lib/toast";

export default function BeneficiariesPage() {
  const router = useRouter();
  const meQuery = useCurrentUser();
  const onboardingQuery = useOnboardingStatus();

  const [createOpen, setCreateOpen] = useState(false);
  const [editingBeneficiary, setEditingBeneficiary] = useState<BeneficiarySummary | null>(null);
  const [deletingBeneficiary, setDeletingBeneficiary] = useState<BeneficiarySummary | null>(
    null
  );
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "PAUSED">("ALL");

  useEffect(() => {
    if (meQuery.isError) {
      router.replace("/login?next=/beneficiaries");
    }
  }, [meQuery.isError, router]);

  const onboarding = onboardingQuery.data;
  const destinationsUnlocked =
    onboarding?.kycStatus === "APPROVED" && Boolean(onboarding?.salaryAccountProvisioned);

  const beneficiariesQuery = useBeneficiaries(destinationsUnlocked);
  const deleteBeneficiary = useDeleteBeneficiary();

  const filteredBeneficiaries = useMemo(() => {
    const list = beneficiariesQuery.data ?? [];
    const term = search.trim().toLowerCase();
    return list.filter((item) => {
      if (statusFilter !== "ALL" && item.status !== statusFilter) {
        return false;
      }
      if (!term) {
        return true;
      }
      return (
        (item.accountName ?? "").toLowerCase().includes(term) ||
        (item.bankName ?? "").toLowerCase().includes(term) ||
        (item.category ?? "").toLowerCase().includes(term) ||
        (item.maskedAccountNumber ?? "").toLowerCase().includes(term)
      );
    });
  }, [beneficiariesQuery.data, search, statusFilter]);

  if (meQuery.isLoading || onboardingQuery.isLoading || !meQuery.data) {
    return (
      <div className="min-h-screen bg-white">
        <TopNav portal="customer" userName="Loading..." />
        <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
          <LoadingSkeleton rows={5} label="Loading beneficiaries" />
        </main>
      </div>
    );
  }

  const user = meQuery.data;
  const allBeneficiaries = beneficiariesQuery.data ?? [];

  const handleConfirmDelete = async () => {
    if (!deletingBeneficiary?.id) {
      return;
    }
    try {
      await deleteBeneficiary.mutateAsync(deletingBeneficiary.id);
      toast.success({
        title: "Beneficiary removed",
        description: `${deletingBeneficiary.accountName ?? "Beneficiary"} was removed.`,
      });
      setDeletingBeneficiary(null);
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
                value="beneficiary"
                onChange={(nextTab) => {
                  if (nextTab === "wallets") {
                    router.push("/wallets");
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
                Add beneficiary
              </Button>
            </div>

            <Card>
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <CardTitle>All Beneficiaries</CardTitle>

                <div className="flex flex-wrap items-center gap-3">
                  <SearchInput
                    aria-label="Search beneficiaries"
                    placeholder="Search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    className="w-full sm:w-52"
                  />
                  <SegmentedTabs
                    ariaLabel="Filter beneficiary status"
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
                {beneficiariesQuery.isLoading ? (
                  <LoadingSkeleton rows={4} label="Loading beneficiaries" />
                ) : beneficiariesQuery.isError ? (
                  <ErrorBanner
                    message={
                      beneficiariesQuery.error instanceof ApiError
                        ? beneficiariesQuery.error.message
                        : "Unable to load beneficiaries right now."
                    }
                    onRetry={() => void beneficiariesQuery.refetch()}
                  />
                ) : allBeneficiaries.length === 0 ? (
                  <EmptyState
                    icon={<Landmark className="h-5 w-5" aria-hidden="true" />}
                    title="No beneficiaries yet"
                    description="Add verified external Nigerian bank accounts for family support, rent, or vendors to include them in your automatic salary split rules."
                    action={
                      <Button
                        type="button"
                        variant="primary"
                        size="md"
                        onClick={() => setCreateOpen(true)}
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        Add First Beneficiary
                      </Button>
                    }
                  />
                ) : filteredBeneficiaries.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-gray-200 bg-surface-subtle px-4 py-10 text-center">
                    <p className="text-sm font-medium text-black">
                      No beneficiaries match your filter
                    </p>
                    <p className="mt-1 text-xs text-gray-700">
                      Try clearing the search query or switching status filter.
                    </p>
                  </div>
                ) : (
                  <>
                    <ResponsiveDataView
                      desktopTable={
                        <Table>
                          <TableHeader>
                            <TableRow className="hover:bg-transparent">
                              <TableHead>Recipient / Entity</TableHead>
                              <TableHead>Bank Name</TableHead>
                              <TableHead>Account Number</TableHead>
                              <TableHead>Category</TableHead>
                              <TableHead>Status</TableHead>
                              <TableHead className="text-right">Action</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {filteredBeneficiaries.map((item) => (
                              <TableRow key={item.id}>
                                <TableCell className="font-medium text-black">
                                  <Link
                                    href={`/beneficiaries/${item.id}`}
                                    className="hover:text-brand-700 hover:underline focus-visible:outline-2 focus-visible:outline-brand-600"
                                  >
                                    {item.accountName}
                                  </Link>
                                </TableCell>
                                <TableCell className="text-gray-850">{item.bankName}</TableCell>
                                <TableCell className="font-mono text-xs text-gray-850">
                                  {item.maskedAccountNumber}
                                </TableCell>
                                <TableCell>
                                  <CategoryBadge>{item.category}</CategoryBadge>
                                </TableCell>
                                <TableCell>
                                  <StatusBadge
                                    status={item.status === "PAUSED" ? "paused" : "active"}
                                    label={item.status === "PAUSED" ? "Paused" : "Active"}
                                  />
                                </TableCell>
                                <TableCell className="text-right">
                                  <div className="inline-flex items-center justify-end gap-1.5">
                                    <Link
                                      href={`/beneficiaries/${item.id}`}
                                      aria-label={`View ${item.accountName}`}
                                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-700 hover:bg-gray-50 hover:text-black focus-visible:outline-2 focus-visible:outline-brand-600"
                                    >
                                      <Eye className="h-4 w-4" aria-hidden="true" />
                                    </Link>
                                    <button
                                      type="button"
                                      aria-label={`Edit ${item.accountName}`}
                                      onClick={() => setEditingBeneficiary(item)}
                                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-700 hover:bg-gray-50 hover:text-black focus-visible:outline-2 focus-visible:outline-brand-600"
                                    >
                                      <Pencil className="h-4 w-4" aria-hidden="true" />
                                    </button>
                                    <button
                                      type="button"
                                      aria-label={`Delete ${item.accountName}`}
                                      onClick={() => setDeletingBeneficiary(item)}
                                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-danger-text hover:bg-danger-bg focus-visible:outline-2 focus-visible:outline-brand-600"
                                    >
                                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                                    </button>
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      }
                      mobileCards={
                        <div className="space-y-3">
                          {filteredBeneficiaries.map((item) => (
                            <div
                              key={item.id}
                              className="rounded-xl border border-gray-100 bg-surface-subtle p-4"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <Link
                                    href={`/beneficiaries/${item.id}`}
                                    className="text-sm font-semibold text-black hover:text-brand-700"
                                  >
                                    {item.accountName}
                                  </Link>
                                  <p className="mt-0.5 text-xs text-gray-700">
                                    {item.bankName} · {item.maskedAccountNumber}
                                  </p>
                                </div>
                                <StatusBadge
                                  status={item.status === "PAUSED" ? "paused" : "active"}
                                  label={item.status === "PAUSED" ? "Paused" : "Active"}
                                />
                              </div>

                              <div className="mt-3 flex items-center justify-between">
                                <CategoryBadge>{item.category}</CategoryBadge>
                                <div className="flex items-center gap-1.5">
                                  <Button variant="ghost" size="sm" asChild>
                                    <Link href={`/beneficiaries/${item.id}`}>View</Link>
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setEditingBeneficiary(item)}
                                  >
                                    Edit
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setDeletingBeneficiary(item)}
                                  >
                                    Delete
                                  </Button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      }
                    />

                    <p className="mt-4 text-xs text-gray-700">
                      Showing {filteredBeneficiaries.length} of {allBeneficiaries.length}{" "}
                      beneficiary entries
                    </p>
                  </>
                )}
              </CardContent>
            </Card>
          </SurfaceFrame>
        )}
      </main>

      <BeneficiaryFormModal open={createOpen} onClose={() => setCreateOpen(false)} />

      <BeneficiaryFormModal
        open={Boolean(editingBeneficiary)}
        onClose={() => setEditingBeneficiary(null)}
        beneficiary={editingBeneficiary}
      />

      <Dialog
        open={Boolean(deletingBeneficiary)}
        onOpenChange={(nextOpen) => (!nextOpen ? setDeletingBeneficiary(null) : undefined)}
      >
        <DialogContent className="max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Remove {deletingBeneficiary?.accountName}?</DialogTitle>
            <DialogDescription>
              Removing this beneficiary archives them from future salary payouts while preserving
              any past transfer history.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="mt-5 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => setDeletingBeneficiary(null)}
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

      <MobileBottomNav />
    </div>
  );
}
