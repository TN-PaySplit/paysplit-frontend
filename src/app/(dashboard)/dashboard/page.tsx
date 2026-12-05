"use client";

import { Check, CheckCircle2, Copy, Lock, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { MobileBottomNav, TopNav } from "@/components/layout/top-nav";
import { ErrorBanner, LoadingSkeleton } from "@/components/shared/state-primitives";
import { StatusBadge, type StatusBadgeVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  SurfaceFrame,
} from "@/components/ui/card";
import { useCurrentUser, useLogout } from "@/features/auth/hooks";
import { SalarySetupModal } from "@/features/onboarding/components/salary-setup-modal";
import {
  useOnboardingStatus,
  useProvisionSalaryAccount,
  useSalaryAccount,
} from "@/features/onboarding/hooks";
import { ApiError } from "@/lib/api/problem-detail";
import { formatKoboToNaira } from "@/lib/money";

function mapKycStatusToBadge(status?: string): StatusBadgeVariant {
  switch (status) {
    case "APPROVED":
      return "approved";
    case "IN_PROGRESS":
      return "in_progress";
    case "PENDING_REVIEW":
      return "pending_review";
    case "REJECTED":
      return "rejected";
    default:
      return "action_required";
  }
}

function DashboardInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const setupQuery = searchParams.get("setup");

  const { data: user, isLoading, error, refetch } = useCurrentUser();
  const onboardingQuery = useOnboardingStatus();
  const salaryAccountQuery = useSalaryAccount();
  const provisionMutation = useProvisionSalaryAccount();
  const logoutMutation = useLogout();

  const [salaryModalOverride, setSalaryModalOverride] = useState<boolean | null>(null);
  const [copiedAccount, setCopiedAccount] = useState(false);

  useEffect(() => {
    if (error instanceof ApiError && error.status === 401) {
      router.replace("/login");
    }
  }, [error, router]);

  const handleLogout = async () => {
    try {
      await logoutMutation.mutateAsync();
    } catch {
      // Clear navigation cleanly even if upstream fails
    }
    router.replace("/login");
  };

  const handleCopyAccount = async (accountNumber: string) => {
    try {
      await navigator.clipboard.writeText(accountNumber);
      setCopiedAccount(true);
      setTimeout(() => setCopiedAccount(false), 2000);
    } catch {
      setCopiedAccount(false);
    }
  };

  if (isLoading || (error instanceof ApiError && error.status === 401)) {
    return (
      <div className="min-h-screen bg-white">
        <TopNav portal="customer" userName="Loading..." />
        <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
          <LoadingSkeleton rows={5} label="Loading your PaySplit dashboard" />
        </main>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="min-h-screen bg-white">
        <TopNav portal="customer" />
        <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
          <ErrorBanner
            title="Unable to load dashboard"
            message={error instanceof Error ? error.message : "Failed to load user profile"}
            onRetry={() => refetch()}
          />
        </main>
      </div>
    );
  }

  const onboarding = onboardingQuery.data;
  const kycStatus = onboarding?.kycStatus ?? user.kycStatus ?? "NOT_STARTED";
  const kycApproved = kycStatus === "APPROVED";
  const salaryModalOpen = salaryModalOverride ?? (setupQuery === "salary" && kycApproved);
  const salaryView = salaryAccountQuery.data;
  const salaryAccount = salaryView?.account ?? onboarding?.salaryAccount;

  const kycCtaHref =
    onboarding?.nextStep === "PROFILE"
      ? "/onboarding/profile"
      : onboarding?.nextStep === "LIVENESS"
        ? "/onboarding/liveness"
        : "/onboarding/kyc";

  const kycCtaLabel =
    kycStatus === "REJECTED"
      ? "Retry KYC"
      : onboarding?.nextStep === "LIVENESS"
        ? "Resume Liveness"
        : "Complete KYC";

  const checklistItems = [
    {
      label: "Profile Basics",
      done: Boolean(onboarding?.profileCompleted),
      href: "/onboarding/profile",
    },
    {
      label: "Identity Verification & Liveness",
      done: kycApproved,
      href: kycCtaHref,
    },
    {
      label: "Dedicated Salary Account",
      done: Boolean(salaryView?.provisioned ?? onboarding?.salaryAccountProvisioned),
      href: kycApproved ? "/dashboard" : kycCtaHref,
    },
    {
      label: "Salary Schedule",
      done: Boolean(onboarding?.salaryScheduleConfigured),
      href: "#salary-account-card",
    },
  ];

  const completedStepsCount = checklistItems.filter((item) => item.done).length;

  return (
    <div className="min-h-screen bg-white pb-24 md:pb-12">
      <TopNav portal="customer" userName={user.firstName ?? "Account"} />

      <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title={`Good day, ${user.firstName ?? "there"}!`}
          subtitle={user.email}
          actions={
            <div className="flex flex-wrap items-center gap-3">
              {kycApproved && salaryAccount ? (
                <>
                  <Button variant="outline" size="md" asChild>
                    <Link href="/split-rules">Split Rules</Link>
                  </Button>
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => setSalaryModalOverride(true)}
                  >
                    Configure Salary
                  </Button>
                </>
              ) : null}
              <Button
                variant="outline"
                size="md"
                isLoading={logoutMutation.isPending}
                onClick={handleLogout}
              >
                Sign out
              </Button>
            </div>
          }
        />

        <div className="space-y-6">
          {/* Setup Checklist Card */}
          <SurfaceFrame>
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-brand-700" aria-hidden="true" />
                      Setup Checklist
                    </CardTitle>
                    <CardDescription className="mt-1">
                      {completedStepsCount} of {checklistItems.length} onboarding milestones completed
                    </CardDescription>
                  </div>
                  <StatusBadge
                    status={mapKycStatusToBadge(kycStatus)}
                    label={kycStatus.replaceAll("_", " ")}
                  />
                </div>
              </CardHeader>

              <CardContent>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {checklistItems.map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center justify-between rounded-xl border border-gray-100 bg-surface-subtle px-4 py-3"
                    >
                      <span className="text-sm font-medium text-black">{item.label}</span>
                      {item.done ? (
                        <CheckCircle2
                          className="h-4 w-4 shrink-0 text-success-text"
                          aria-label="Completed"
                        />
                      ) : (
                        <span className="text-xs font-medium text-gray-700">Pending</span>
                      )}
                    </div>
                  ))}
                </div>

                {!kycApproved ? (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-100 bg-brand-50/60 px-4 py-3">
                    <p className="text-sm text-gray-800">
                      Complete regional identity verification and liveness to unlock your dedicated
                      salary virtual account and automated salary splitting.
                    </p>
                    <Button variant="primary" size="md" asChild>
                      <Link href={kycCtaHref}>{kycCtaLabel}</Link>
                    </Button>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          </SurfaceFrame>

          {/* Dedicated Salary Collection Virtual Account Card */}
          <SurfaceFrame id="salary-account-card">
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-brand-700" aria-hidden="true" />
                      Dedicated Salary Collection Account
                    </CardTitle>
                    <CardDescription className="mt-1">
                      Share this virtual bank account with your employer to trigger automatic salary
                      splits on confirmed deposits.
                    </CardDescription>
                  </div>
                  {salaryAccount ? (
                    <StatusBadge status="active" label={salaryAccount.status ?? "ACTIVE"} />
                  ) : (
                    <StatusBadge status="paused" label="LOCKED" />
                  )}
                </div>
              </CardHeader>

              <CardContent>
                {salaryAccountQuery.isLoading ? (
                  <LoadingSkeleton rows={3} label="Loading dedicated salary account" />
                ) : !kycApproved ? (
                  <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-dashed border-gray-200 bg-surface-subtle p-6 sm:flex-row sm:items-center">
                    <div className="flex items-start gap-3">
                      <Lock className="mt-0.5 h-5 w-5 shrink-0 text-gray-700" aria-hidden="true" />
                      <div>
                        <p className="text-sm font-semibold text-black">
                          Salary Virtual Account Locked
                        </p>
                        <p className="mt-1 text-xs text-gray-700">
                          Your Paystack virtual collection account will be provisioned immediately
                          after KYC approval.
                        </p>
                      </div>
                    </div>
                    <Button variant="outline" size="md" asChild>
                      <Link href={kycCtaHref}>{kycCtaLabel}</Link>
                    </Button>
                  </div>
                ) : !salaryAccount ? (
                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-150 bg-surface-subtle p-5">
                    <p className="text-sm text-gray-800">
                      Your identity is approved. Provision your dedicated salary collection account
                      now.
                    </p>
                    <Button
                      variant="primary"
                      size="md"
                      isLoading={provisionMutation.isPending}
                      onClick={() => provisionMutation.mutate()}
                    >
                      Provision Salary Account
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-5">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div className="rounded-xl border border-gray-150 bg-kpi-gradient p-4">
                        <p className="text-xs font-medium text-gray-700">Bank Name</p>
                        <p className="mt-1 text-base font-semibold text-black">
                          {salaryAccount.bankName}
                        </p>
                      </div>

                      <div className="rounded-xl border border-gray-150 bg-kpi-gradient p-4">
                        <p className="text-xs font-medium text-gray-700">Account Number</p>
                        <div className="mt-1 flex items-center justify-between gap-2">
                          <span className="tabular-money text-lg font-bold tracking-wide text-black">
                            {salaryAccount.accountNumber}
                          </span>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            aria-label="Copy salary account number"
                            onClick={() => handleCopyAccount(salaryAccount.accountNumber ?? "")}
                          >
                            {copiedAccount ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-success-text" aria-hidden="true" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                Copy
                              </>
                            )}
                          </Button>
                        </div>
                      </div>

                      <div className="rounded-xl border border-gray-150 bg-kpi-gradient p-4">
                        <p className="text-xs font-medium text-gray-700">Account Name</p>
                        <p className="mt-1 text-base font-semibold text-black">
                          {salaryAccount.accountName}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 rounded-xl border border-gray-100 bg-surface-subtle p-4 sm:grid-cols-3">
                      <div>
                        <p className="text-xs font-medium text-gray-700">Employer</p>
                        <p className="mt-1 text-sm font-semibold text-black">
                          {salaryAccount.employerName ?? "Not configured yet"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs font-medium text-gray-700">Expected Monthly Salary</p>
                        <p className="tabular-money mt-1 text-sm font-semibold text-black">
                          {typeof salaryAccount.expectedSalaryMinor === "number"
                            ? formatKoboToNaira(salaryAccount.expectedSalaryMinor, {
                                currency: salaryAccount.currencyCode ?? "NGN",
                              })
                            : "Not configured yet"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs font-medium text-gray-700">Next Expected Payday</p>
                        <p className="mt-1 text-sm font-semibold text-black">
                          {salaryAccount.nextExpectedPayday
                            ? `${salaryAccount.nextExpectedPayday} (Day ${salaryAccount.expectedSalaryDay})`
                            : "Not configured yet"}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-gray-700">
                        {salaryAccount.expectedPaydayDisclaimer ??
                          "Expected date only — splits execute only when a salary deposit is confirmed."}
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSalaryModalOverride(true)}
                      >
                        {salaryAccount.employerName ? "Edit Salary Schedule" : "Configure Salary"}
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </SurfaceFrame>
        </div>
      </main>

      <SalarySetupModal
        open={salaryModalOpen}
        onClose={() => {
          setSalaryModalOverride(false);
          if (setupQuery === "salary") {
            router.replace("/dashboard");
          }
        }}
        defaultEmployer={salaryAccount?.employerName}
        defaultSalaryMinor={salaryAccount?.expectedSalaryMinor}
        defaultSalaryDay={salaryAccount?.expectedSalaryDay}
      />

      <MobileBottomNav />
    </div>
  );
}

export default function CustomerDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white">
          <TopNav portal="customer" userName="Loading..." />
          <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
            <LoadingSkeleton rows={5} label="Loading dashboard" />
          </main>
        </div>
      }
    >
      <DashboardInner />
    </Suspense>
  );
}
