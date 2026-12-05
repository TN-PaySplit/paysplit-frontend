"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, Coins, ShieldAlert, UserCheck, UserX } from "lucide-react";
import { AdminPortalShell } from "@/components/layout/admin-portal-shell";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState, ErrorBanner, LoadingSkeleton } from "@/components/shared/state-primitives";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, SurfaceFrame } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SimulatePayInModal } from "@/features/admin/components/simulate-payin-modal";
import {
  useAdminUserDetail,
  useReviewAdminUserKyc,
  useUpdateAdminUserStatus,
} from "@/features/admin/hooks";
import {
  formatAdminDateTime,
  mapAdminKycBadge,
  mapAdminOperationBadge,
} from "@/features/admin/utils";
import { ApiError } from "@/lib/api/problem-detail";
import { formatKoboToNaira } from "@/lib/money";

function AdminUserDetailContent({ userId }: { userId: string }) {
  const detailQuery = useAdminUserDetail(userId);
  const statusMutation = useUpdateAdminUserStatus(userId);
  const kycMutation = useReviewAdminUserKyc(userId);

  const [payInModalOpen, setPayInModalOpen] = React.useState(false);
  const [statusDialogOpen, setStatusDialogOpen] = React.useState(false);
  const [kycDialogDecision, setKycDialogDecision] = React.useState<"APPROVE" | "REJECT" | null>(
    null
  );
  const [actionReason, setActionReason] = React.useState("");
  const [feedbackMessage, setFeedbackMessage] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);

  if (detailQuery.isLoading) {
    return <LoadingSkeleton rows={6} label="Loading customer compliance details" />;
  }

  if (detailQuery.error || !detailQuery.data) {
    return (
      <ErrorBanner
        title="Unable to load customer details"
        message={
          detailQuery.error instanceof Error
            ? detailQuery.error.message
            : "Customer record not found"
        }
        onRetry={() => detailQuery.refetch()}
      />
    );
  }

  const user = detailQuery.data;
  const kycBadge = mapAdminKycBadge(user.kycStatus);
  const wallets = user.wallets ?? [];
  const beneficiaries = user.beneficiaries ?? [];
  const rules = user.splitRules ?? [];
  const deposits = user.recentDeposits ?? [];
  const executions = user.recentExecutions ?? [];

  const handleConfirmStatusToggle = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    setFeedbackMessage(null);
    try {
      const nextActive = !user.active;
      await statusMutation.mutateAsync({
        active: nextActive,
        reason: actionReason.trim() || undefined,
      });
      setStatusDialogOpen(false);
      setActionReason("");
      setFeedbackMessage(
        nextActive
          ? "Customer account reactivated and audit log updated."
          : "Customer account suspended and all active sessions revoked."
      );
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Failed to update account status");
    }
  };

  const handleConfirmKycReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!kycDialogDecision) return;
    setActionError(null);
    setFeedbackMessage(null);
    if (kycDialogDecision === "REJECT" && actionReason.trim().length < 5) {
      setActionError("Please enter a clear rejection reason (at least 5 characters).");
      return;
    }
    try {
      await kycMutation.mutateAsync({
        decision: kycDialogDecision,
        reason: actionReason.trim() || undefined,
      });
      setKycDialogDecision(null);
      setActionReason("");
      setFeedbackMessage(
        kycDialogDecision === "APPROVE"
          ? "Customer KYC approved and virtual salary account provisioned."
          : "Customer KYC marked rejected and notification sent."
      );
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Failed to submit KYC review");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-sm">
        <Link
          href="/admin/users"
          className="inline-flex items-center gap-1.5 font-medium text-brand-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Manage Users
        </Link>
      </div>

      <PageHeader
        title={`${user.firstName} ${user.lastName}`}
        subtitle={`${user.email} • ${user.countryCode ?? "NG"} • ${user.timezone ?? "Africa/Lagos"}`}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            {user.salaryAccount ? (
              <Button variant="primary" size="md" onClick={() => setPayInModalOpen(true)}>
                <Coins className="h-4 w-4" aria-hidden="true" />
                Simulate Salary Pay-In
              </Button>
            ) : null}

            <Button
              variant={user.active ? "destructive" : "brandOutline"}
              size="md"
              onClick={() => {
                setActionError(null);
                setActionReason("");
                setStatusDialogOpen(true);
              }}
            >
              {user.active ? (
                <>
                  <UserX className="h-4 w-4" aria-hidden="true" />
                  Suspend Account
                </>
              ) : (
                <>
                  <UserCheck className="h-4 w-4" aria-hidden="true" />
                  Reactivate Account
                </>
              )}
            </Button>
          </div>
        }
      />

      {feedbackMessage ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-success-accent/30 bg-success-bg px-4 py-3 text-sm font-medium text-success-text"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{feedbackMessage}</span>
        </div>
      ) : null}

      <SurfaceFrame>
        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>Identity &amp; Compliance (KYC)</CardTitle>
                <div className="flex items-center gap-2">
                  <StatusBadge status={kycBadge.variant} label={kycBadge.label} />
                  <StatusBadge
                    status={user.active ? "active" : "failed"}
                    label={user.active ? "Active" : "Suspended"}
                  />
                </div>
              </div>
              <CardDescription>
                Sensitive identity values are masked by server policy and never exposed in raw form.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {user.latestKyc ? (
                <dl className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <dt className="text-xs text-gray-700">Provider / Region</dt>
                    <dd className="font-medium text-black">
                      {user.latestKyc.providerName} ({user.latestKyc.regionCode})
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-gray-700">Document / ID Type</dt>
                    <dd className="font-medium text-black">
                      {user.latestKyc.idType} • {user.latestKyc.idMasked}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-gray-700">Liveness Check</dt>
                    <dd className="font-medium text-black">
                      {user.latestKyc.livenessPassed ? "Passed" : "Pending / Failed"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-gray-700">Submitted</dt>
                    <dd className="font-medium text-black">
                      {formatAdminDateTime(user.latestKyc.createdAt)}
                    </dd>
                  </div>
                  {user.latestKyc.failureReason ? (
                    <div className="col-span-2 rounded-xl bg-danger-bg px-3 py-2 text-xs text-danger-text">
                      Failure reason: {user.latestKyc.failureReason}
                    </div>
                  ) : null}
                </dl>
              ) : (
                <p className="text-sm text-gray-700">
                  Customer has not submitted an identity check yet.
                </p>
              )}

              <div className="flex flex-wrap gap-2 pt-2">
                <Button
                  variant="brandOutline"
                  size="sm"
                  onClick={() => {
                    setActionError(null);
                    setActionReason("");
                    setKycDialogDecision("APPROVE");
                  }}
                >
                  Approve KYC
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setActionError(null);
                    setActionReason("");
                    setKycDialogDecision("REJECT");
                  }}
                >
                  <ShieldAlert className="h-4 w-4 text-danger-text" aria-hidden="true" />
                  Reject KYC
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>Salary Collection Account</CardTitle>
                {user.salaryAccount ? (
                  <StatusBadge status="active" label={user.salaryAccount.status} />
                ) : (
                  <StatusBadge status="pending" label="Not Provisioned" />
                )}
              </div>
              <CardDescription>
                Dedicated virtual account provisioned for confirmed employer deposits.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {user.salaryAccount ? (
                <dl className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <dt className="text-xs text-gray-700">Bank / Account</dt>
                    <dd className="font-semibold text-black">
                      {user.salaryAccount.bankName} • {user.salaryAccount.accountNumber}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-gray-700">Current Ledger Balance</dt>
                    <dd className="tabular-money font-bold text-brand-700">
                      {formatKoboToNaira(user.salaryAccount.currentBalanceMinor ?? 0, {
                        currency: user.salaryAccount.currencyCode ?? "NGN",
                      })}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-gray-700">Employer</dt>
                    <dd className="font-medium text-black">
                      {user.salaryAccount.employerName ?? "Not specified"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-gray-700">Expected Monthly Pay</dt>
                    <dd className="tabular-money font-medium text-black">
                      {user.salaryAccount.expectedSalaryMinor
                        ? `${formatKoboToNaira(user.salaryAccount.expectedSalaryMinor, {
                            showDecimals: false,
                          })} (Day ${user.salaryAccount.expectedSalaryDay ?? "—"})`
                        : "Not configured"}
                    </dd>
                  </div>
                </dl>
              ) : (
                <p className="text-sm text-gray-700">
                  Virtual salary account is provisioned automatically once identity verification is
                  approved.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Wallets ({wallets.length}) &amp; Beneficiaries ({beneficiaries.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {wallets.length === 0 && beneficiaries.length === 0 ? (
                <p className="text-sm text-gray-700">No destinations created yet.</p>
              ) : (
                <div className="space-y-3">
                  {wallets.map((w) => (
                    <div
                      key={w.id}
                      className="flex items-center justify-between rounded-xl border border-gray-100 bg-surface-subtle px-3.5 py-2.5 text-sm"
                    >
                      <div>
                        <p className="font-medium text-black">{w.name}</p>
                        <p className="text-xs text-gray-700">{w.category} Wallet</p>
                      </div>
                      <span className="tabular-money font-semibold text-black">
                        {formatKoboToNaira(w.balanceMinor ?? 0)}
                      </span>
                    </div>
                  ))}
                  {beneficiaries.map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center justify-between rounded-xl border border-gray-100 bg-white px-3.5 py-2.5 text-sm"
                    >
                      <div>
                        <p className="font-medium text-black">{b.accountName}</p>
                        <p className="text-xs text-gray-700">
                          {b.bankName} • {b.maskedAccountNumber}
                        </p>
                      </div>
                      <StatusBadge
                        status={b.status === "ACTIVE" ? "active" : "paused"}
                        label={b.status}
                      />
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Configured Split Rules ({rules.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {rules.length === 0 ? (
                <p className="text-sm text-gray-700">Customer has not created split rules yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {rules.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between rounded-xl border border-gray-100 bg-white px-3.5 py-2.5 text-sm"
                    >
                      <div>
                        <p className="font-medium text-black">
                          P{r.priority} • {r.name}
                        </p>
                        <p className="text-xs text-gray-700">
                          {r.destinationType} •{" "}
                          {r.allocationType === "FIXED"
                            ? formatKoboToNaira(r.fixedAmountMinor ?? 0)
                            : `${((r.percentageBps ?? 0) / 100).toFixed(2)}%`}
                        </p>
                      </div>
                      <StatusBadge
                        status={r.status === "ACTIVE" ? "active" : "paused"}
                        label={r.status}
                      />
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="mt-5">
          <CardHeader>
            <CardTitle>Recent Deposits &amp; Split Executions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {deposits.length === 0 && executions.length === 0 ? (
              <EmptyState
                title="No deposit or split activity yet"
                description="Use Simulate Salary Pay-In above to run a verified deposit and split test."
              />
            ) : (
              <div className="grid gap-5 lg:grid-cols-2">
                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-700">
                    Salary Deposits ({deposits.length})
                  </h3>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Sender / Ref</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {deposits.map((d) => {
                        const badge = mapAdminOperationBadge(d.status);
                        return (
                          <TableRow key={d.id}>
                            <TableCell>
                              <div className="font-medium text-black">{d.senderName}</div>
                              <div className="font-mono text-xs text-gray-700">
                                {d.providerReference}
                              </div>
                            </TableCell>
                            <TableCell>
                              <StatusBadge status={badge.variant} label={badge.label} />
                            </TableCell>
                            <TableCell className="tabular-money text-right font-semibold text-black">
                              {formatKoboToNaira(d.amountMinor ?? 0, {
                                currency: d.currencyCode ?? "NGN",
                              })}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>

                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-700">
                    Split Executions ({executions.length})
                  </h3>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Trigger</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Allocated</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {executions.map((ex) => {
                        const badge = mapAdminOperationBadge(ex.status);
                        return (
                          <TableRow key={ex.id}>
                            <TableCell>
                              <div className="font-medium text-black">{ex.triggerType}</div>
                              <div className="text-xs text-gray-700">
                                {formatAdminDateTime(ex.startedAt)}
                              </div>
                            </TableCell>
                            <TableCell>
                              <StatusBadge status={badge.variant} label={badge.label} />
                            </TableCell>
                            <TableCell className="tabular-money text-right font-semibold text-black">
                              {formatKoboToNaira(ex.totalAllocatedMinor ?? 0, {
                                currency: ex.currencyCode ?? "NGN",
                              })}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </SurfaceFrame>

      {user.salaryAccount ? (
        <SimulatePayInModal
          open={payInModalOpen}
          onOpenChange={setPayInModalOpen}
          targetUserId={userId}
          targetUserName={`${user.firstName} ${user.lastName}`}
          defaultSenderName={user.salaryAccount.employerName}
          onSuccess={(result) =>
            setFeedbackMessage(
              `Credited ${formatKoboToNaira(result.amountMinor ?? 0)} (${result.providerReference}) — Status: ${result.status}.`
            )
          }
        />
      ) : null}

      <Dialog open={statusDialogOpen} onOpenChange={setStatusDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {user.active ? "Suspend Customer Account" : "Reactivate Customer Account"}
            </DialogTitle>
            <DialogDescription>
              {user.active
                ? "Suspending immediately blocks login and revokes active customer sessions."
                : "Reactivating allows the customer to sign in again."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmStatusToggle} className="mt-4 space-y-4">
            {actionError ? <ErrorBanner title="Action failed" message={actionError} /> : null}
            <div>
              <Label htmlFor="status-reason">Audit Reason (optional)</Label>
              <Input
                id="status-reason"
                placeholder="e.g. Compliance review completed"
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
                className="mt-1.5"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setStatusDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant={user.active ? "destructive" : "primary"}
                isLoading={statusMutation.isPending}
              >
                {user.active ? "Confirm Suspension" : "Confirm Reactivation"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={kycDialogDecision !== null}
        onOpenChange={(open) => {
          if (!open) setKycDialogDecision(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {kycDialogDecision === "APPROVE"
                ? "Approve Customer Identity Verification"
                : "Reject Customer Identity Verification"}
            </DialogTitle>
            <DialogDescription>
              {kycDialogDecision === "APPROVE"
                ? "Approving KYC immediately provisions the customer's PaySplit Salary Account."
                : "Enter a clear reason shown to the customer so they can re-submit valid details."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmKycReview} className="mt-4 space-y-4">
            {actionError ? <ErrorBanner title="Review failed" message={actionError} /> : null}
            <div>
              <Label htmlFor="kyc-reason">
                {kycDialogDecision === "REJECT" ? "Rejection Reason (required)" : "Review Notes"}
              </Label>
              <Input
                id="kyc-reason"
                placeholder={
                  kycDialogDecision === "REJECT"
                    ? "e.g. Document mismatch on BVN record"
                    : "Manual compliance check passed"
                }
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
                className="mt-1.5"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setKycDialogDecision(null)}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant={kycDialogDecision === "REJECT" ? "destructive" : "primary"}
                isLoading={kycMutation.isPending}
              >
                {kycDialogDecision === "APPROVE" ? "Confirm Approval" : "Confirm Rejection"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function AdminUserDetailPage() {
  const params = useParams<{ id: string }>();
  const userId = params?.id ?? "";
  return <AdminPortalShell>{() => <AdminUserDetailContent userId={userId} />}</AdminPortalShell>;
}
