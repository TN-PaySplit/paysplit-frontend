"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Coins } from "lucide-react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { AdminPortalShell } from "@/components/layout/admin-portal-shell";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState, ErrorBanner, LoadingSkeleton } from "@/components/shared/state-primitives";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  SurfaceFrame,
} from "@/components/ui/card";
import { FormFieldError, Input, Label } from "@/components/ui/input";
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
import {
  useAdminTestPayIns,
  useAdminUsers,
  useSimulateAdminPayIn,
  type AdminTestPayIn,
} from "@/features/admin/hooks";
import { simulatePayInSchema, type SimulatePayInFormValues } from "@/features/admin/schemas";
import { formatAdminDateTime, mapAdminOperationBadge } from "@/features/admin/utils";
import { ApiError } from "@/lib/api/problem-detail";
import { formatKoboToNaira, parseNairaInputToKobo } from "@/lib/money";

function AdminPayInContent() {
  const [page, setPage] = React.useState(0);
  const [latestRun, setLatestRun] = React.useState<AdminTestPayIn | null>(null);

  const usersQuery = useAdminUsers({ kycStatus: "APPROVED", accountStatus: "ACTIVE", page: 0, size: 50 });
  const payInsQuery = useAdminTestPayIns(page, 10);
  const simulateMutation = useSimulateAdminPayIn();

  const eligibleUsers = React.useMemo(
    () => (usersQuery.data?.items ?? []).filter((u) => u.hasSalaryAccount),
    [usersQuery.data?.items]
  );

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<SimulatePayInFormValues>({
    resolver: zodResolver(simulatePayInSchema),
    defaultValues: {
      userId: "",
      amountNaira: "500000",
      senderName: "Admin Sandbox Payroll",
      triggerAutoSplit: true,
      notes: "",
    },
  });

  const selectedUserId = watch("userId");

  React.useEffect(() => {
    const first = eligibleUsers[0];
    if (!selectedUserId && first?.id) {
      setValue("userId", first.id);
    }
  }, [eligibleUsers, selectedUserId, setValue]);

  const onSubmit = async (values: SimulatePayInFormValues) => {
    setLatestRun(null);
    const amountMinor = parseNairaInputToKobo(values.amountNaira);
    if (!amountMinor) return;
    try {
      const created = await simulateMutation.mutateAsync({
        idempotencyKey: crypto.randomUUID(),
        payload: {
          userId: values.userId,
          amountMinor,
          senderName: values.senderName?.trim() || undefined,
          triggerAutoSplit: values.triggerAutoSplit,
          notes: values.notes?.trim() || undefined,
        },
      });
      setLatestRun(created);
      setPage(0);
    } catch {
      // Displayed via simulateMutation.error
    }
  };

  const payInItems = payInsQuery.data?.items ?? [];
  const apiError = simulateMutation.error instanceof ApiError ? simulateMutation.error : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Test Salary Pay-In"
        subtitle="Simulate confirmed employer salary deposits for KYC-verified customers in test mode and inspect split execution results."
      />

      <SurfaceFrame>
        <div className="grid gap-5 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle>Run Test Salary Deposit</CardTitle>
              <CardDescription>
                Uses an atomic idempotency key per run to post a confirmed deposit and optional
                automatic split execution.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {usersQuery.isLoading ? (
                <LoadingSkeleton rows={3} label="Loading verified customers" />
              ) : eligibleUsers.length === 0 ? (
                <EmptyState
                  title="No eligible verified customers"
                  description="Approve customer KYC to provision an active Salary Account before triggering a test salary pay-in."
                  action={
                    <Button variant="brandOutline" size="sm" asChild>
                      <Link href="/admin/users">Browse Customers</Link>
                    </Button>
                  }
                />
              ) : (
                <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
                  {apiError ? (
                    <ErrorBanner title="Pay-in simulation failed" message={apiError.message} />
                  ) : null}

                  {latestRun ? (
                    <div
                      role="status"
                      className="flex items-start gap-2.5 rounded-xl border border-success-accent/30 bg-success-bg px-3.5 py-2.5 text-xs text-success-text"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <div>
                        <p className="font-semibold">Test salary deposit recorded</p>
                        <p>
                          Credited {formatKoboToNaira(latestRun.amountMinor ?? 0)} to{" "}
                          {latestRun.targetUserName} ({latestRun.providerReference}) —{" "}
                          {latestRun.status}.
                        </p>
                      </div>
                    </div>
                  ) : null}

                  <div>
                    <Label htmlFor="payin-customer">Target Verified Customer</Label>
                    <select
                      id="payin-customer"
                      aria-invalid={Boolean(errors.userId) || undefined}
                      aria-describedby={errors.userId ? "payin-customer-error" : undefined}
                      className="mt-1.5 flex h-11 w-full rounded-xl border border-gray-200 bg-white px-3.5 text-sm text-black focus:border-brand-600 focus:outline-none"
                      {...register("userId")}
                    >
                      <option value="">Select verified customer...</option>
                      {eligibleUsers.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.firstName} {u.lastName} ({u.email}) — {u.maskedSalaryAccountNumber}
                        </option>
                      ))}
                    </select>
                    <FormFieldError id="payin-customer-error" message={errors.userId?.message} />
                  </div>

                  <div>
                    <Label htmlFor="payin-amount">Deposit Amount (NGN)</Label>
                    <Input
                      id="payin-amount"
                      placeholder="e.g. 500000"
                      className="mt-1.5"
                      aria-invalid={Boolean(errors.amountNaira) || undefined}
                      aria-describedby={errors.amountNaira ? "payin-amount-error" : undefined}
                      {...register("amountNaira")}
                    />
                    <FormFieldError id="payin-amount-error" message={errors.amountNaira?.message} />
                  </div>

                  <div>
                    <Label htmlFor="payin-sender">Employer / Sender Name</Label>
                    <Input
                      id="payin-sender"
                      placeholder="Talent Nation Ltd"
                      className="mt-1.5"
                      {...register("senderName")}
                    />
                    <FormFieldError message={errors.senderName?.message} />
                  </div>

                  <div>
                    <Label htmlFor="payin-notes">Audit Notes (optional)</Label>
                    <Input
                      id="payin-notes"
                      placeholder="QA automated salary simulation"
                      className="mt-1.5"
                      {...register("notes")}
                    />
                    <FormFieldError message={errors.notes?.message} />
                  </div>

                  <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-gray-150 bg-surface-subtle px-3.5 py-2.5 text-sm text-gray-850">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-gray-300 text-brand-700 focus:ring-brand-600"
                      {...register("triggerAutoSplit")}
                    />
                    <span>Automatically run active split rules after credit</span>
                  </label>

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    isLoading={simulateMutation.isPending}
                    className="w-full"
                  >
                    <Coins className="h-4 w-4" aria-hidden="true" />
                    Credit Test Salary Pay-In
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle>Test Pay-In Runs</CardTitle>
              <CardDescription>
                Immutable log of simulated salary credits triggered from the Admin console.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {payInsQuery.isLoading ? (
                <LoadingSkeleton rows={4} label="Loading test salary pay-in history" />
              ) : payInsQuery.error ? (
                <ErrorBanner
                  title="Unable to load test pay-in history"
                  message={
                    payInsQuery.error instanceof Error
                      ? payInsQuery.error.message
                      : "Failed to load pay-in runs"
                  }
                  onRetry={() => payInsQuery.refetch()}
                />
              ) : payInItems.length === 0 ? (
                <EmptyState
                  title="No Admin Test Runs"
                  description="No simulated salary pay-ins have been executed yet. Submit the form to run an end-to-end test salary split."
                />
              ) : (
                <>
                  <ResponsiveDataView
                    desktopTable={
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Customer &amp; Ref</TableHead>
                            <TableHead>Sender</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Amount</TableHead>
                            <TableHead>Timestamp</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {payInItems.map((run) => {
                            const badge = mapAdminOperationBadge(run.status);
                            return (
                              <TableRow key={run.id}>
                                <TableCell>
                                  <Link
                                    href={`/admin/users/${run.targetUserId}`}
                                    className="font-medium text-brand-700 hover:underline"
                                  >
                                    {run.targetUserName}
                                  </Link>
                                  <div className="font-mono text-xs text-gray-700">
                                    {run.providerReference}
                                  </div>
                                </TableCell>
                                <TableCell className="text-xs text-gray-850">
                                  <div>{run.senderName}</div>
                                  {run.notes ? (
                                    <div className="text-gray-700">{run.notes}</div>
                                  ) : null}
                                </TableCell>
                                <TableCell>
                                  <StatusBadge status={badge.variant} label={badge.label} />
                                </TableCell>
                                <TableCell className="tabular-money text-right font-semibold text-black">
                                  {formatKoboToNaira(run.amountMinor ?? 0, {
                                    currency: run.currencyCode ?? "NGN",
                                  })}
                                </TableCell>
                                <TableCell className="whitespace-nowrap text-xs text-gray-700">
                                  {formatAdminDateTime(run.createdAt)}
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    }
                    mobileCards={
                      <div className="space-y-3">
                        {payInItems.map((run) => {
                          const badge = mapAdminOperationBadge(run.status);
                          return (
                            <div
                              key={run.id}
                              className="rounded-xl border border-gray-100 bg-white p-3.5 text-sm"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <p className="font-semibold text-black">{run.targetUserName}</p>
                                  <p className="font-mono text-xs text-gray-700">
                                    {run.providerReference}
                                  </p>
                                </div>
                                <span className="tabular-money font-semibold text-black">
                                  {formatKoboToNaira(run.amountMinor ?? 0, {
                                    currency: run.currencyCode ?? "NGN",
                                  })}
                                </span>
                              </div>
                              <div className="mt-2 flex items-center justify-between text-xs text-gray-700">
                                <StatusBadge status={badge.variant} label={badge.label} />
                                <span>{formatAdminDateTime(run.createdAt)}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    }
                  />

                  <Pagination
                    page={(payInsQuery.data?.page ?? 0) + 1}
                    totalPages={payInsQuery.data?.totalPages ?? 1}
                    showingCount={payInItems.length}
                    totalCount={payInsQuery.data?.totalElements ?? payInItems.length}
                    entityLabel="test pay-ins"
                    onPageChange={(next) => setPage(next - 1)}
                  />
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </SurfaceFrame>
    </div>
  );
}

export default function AdminPayInPage() {
  return <AdminPortalShell>{() => <AdminPayInContent />}</AdminPortalShell>;
}
