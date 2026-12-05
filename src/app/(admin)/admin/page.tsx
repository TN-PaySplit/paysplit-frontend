"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronRight, Coins, Eye, Receipt } from "lucide-react";
import { AdminPortalShell } from "@/components/layout/admin-portal-shell";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState, ErrorBanner, LoadingSkeleton } from "@/components/shared/state-primitives";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, KpiCard, SurfaceFrame } from "@/components/ui/card";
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
import { useAdminOverview } from "@/features/admin/hooks";
import { formatAdminDate, mapAdminKycBadge, mapAdminOperationBadge } from "@/features/admin/utils";
import { formatKoboToNaira } from "@/lib/money";

function getGreeting(date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
}

function getFormattedToday(date = new Date()): string {
  const weekday = date.toLocaleDateString("en-US", { weekday: "long" });
  const month = date.toLocaleDateString("en-US", { month: "long" });
  const day = date.getDate();
  const year = date.getFullYear();
  return `${weekday}, ${month} ${day}, ${year}`;
}

function AdminOverviewContent({ adminName }: { adminName: string }) {
  const { data: overview, isLoading, error, refetch } = useAdminOverview();
  const [userQuery, setUserQuery] = React.useState("");
  const [paymentQuery, setPaymentQuery] = React.useState("");

  const recentUsers = React.useMemo(() => {
    const list = overview?.recentUsers ?? [];
    const q = userQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (u) =>
        `${u.firstName ?? ""} ${u.lastName ?? ""}`.toLowerCase().includes(q) ||
        (u.email ?? "").toLowerCase().includes(q)
    );
  }, [overview?.recentUsers, userQuery]);

  const recentPayments = React.useMemo(() => {
    const list = overview?.recentSalaryPayments ?? [];
    const q = paymentQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (p) =>
        (p.userName ?? "").toLowerCase().includes(q) ||
        (p.userEmail ?? "").toLowerCase().includes(q) ||
        (p.payId ?? "").toLowerCase().includes(q) ||
        (p.providerReference ?? "").toLowerCase().includes(q)
    );
  }, [overview?.recentSalaryPayments, paymentQuery]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${getGreeting()}, ${adminName}!`}
        subtitle={getFormattedToday()}
        actions={
          <Button variant="primary" size="md" asChild>
            <Link href="/admin/pay-in">
              <Coins className="h-4 w-4" aria-hidden="true" />
              Trigger Test Pay-In
            </Link>
          </Button>
        }
      />

      {isLoading ? (
        <LoadingSkeleton rows={6} label="Loading platform overview metrics" />
      ) : error || !overview ? (
        <ErrorBanner
          title="Unable to load admin overview"
          message={error instanceof Error ? error.message : "Failed to fetch overview metrics"}
          onRetry={() => refetch()}
        />
      ) : (
        <>
          <section aria-label="Platform key metrics" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label="Total Users"
              value={(overview.totalUsers ?? 0).toLocaleString("en-NG")}
              href="/admin/users"
              hrefLabel="Browse registered users"
              footer={
                <div className="flex items-center justify-between gap-2">
                  <span>Registered customers</span>
                  <Link href="/admin/users" className="font-medium text-brand-700 hover:underline">
                    Browse/view all
                  </Link>
                </div>
              }
            />

            <KpiCard
              label="Verified Users"
              value={(overview.verifiedUsers ?? 0).toLocaleString("en-NG")}
              href="/admin/users?kycStatus=APPROVED"
              hrefLabel="View verified users"
              footer={<span>{overview.verificationRatePercent ?? 0}% verification rate</span>}
            />

            <KpiCard
              label="Pending Verification"
              value={(overview.pendingVerificationUsers ?? 0).toLocaleString("en-NG")}
              href="/admin/users?kycStatus=PENDING_REVIEW"
              hrefLabel="Review pending verifications"
              footer={<span>Pending compliance ID review</span>}
            />

            <KpiCard
              label="Total Salary Paid"
              value={formatKoboToNaira(overview.totalSalaryPaidMinor ?? 0, { showDecimals: false })}
              href="/admin/transactions"
              hrefLabel="View platform ledger"
              footer={
                <span>
                  disbursed across {(overview.paidUsersCount ?? 0).toLocaleString("en-NG")} user
                  {(overview.paidUsersCount ?? 0) === 1 ? "" : "s"}
                </span>
              }
            />
          </section>

          {((overview.failedOrPendingTransfersCount ?? 0) > 0 ||
            (overview.failedWebhooksCount ?? 0) > 0) ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-warning-accent/30 bg-warning-bg px-4 py-3 text-sm text-gray-900">
              <span>
                Attention needed: {overview.failedOrPendingTransfersCount ?? 0} pending/failed
                transfers and {overview.failedWebhooksCount ?? 0} failed webhook events.
              </span>
              <Link
                href="/admin/settings#operations"
                className="font-medium text-brand-700 hover:underline"
              >
                Inspect system health
              </Link>
            </div>
          ) : null}

          <SurfaceFrame>
            <div className="grid gap-5 lg:grid-cols-2">
              <Card>
                <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <CardTitle>Recent Users</CardTitle>
                  <div className="w-full sm:w-52">
                    <SearchInput
                      aria-label="Search recent users"
                      placeholder="Search"
                      value={userQuery}
                      onChange={(e) => setUserQuery(e.target.value)}
                    />
                  </div>
                </CardHeader>
                <CardContent>
                  {recentUsers.length === 0 ? (
                    <EmptyState
                      title="No matching customers"
                      description="Registered customers will appear here once they sign up."
                    />
                  ) : (
                    <ResponsiveDataView
                      desktopTable={
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="px-2.5">Customer</TableHead>
                              <TableHead className="px-2.5">Joined</TableHead>
                              <TableHead className="px-2.5">Verification</TableHead>
                              <TableHead className="px-2.5">Status</TableHead>
                              <TableHead className="px-2.5 text-right">Action</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {recentUsers.map((u) => {
                              const kycBadge = mapAdminKycBadge(u.kycStatus);
                              return (
                                <TableRow key={u.id}>
                                  <TableCell className="px-2.5 py-2.5">
                                    <div className="max-w-[140px] truncate font-medium text-black">
                                      {u.firstName} {u.lastName}
                                    </div>
                                    <div className="max-w-[140px] truncate text-xs text-gray-700">
                                      {u.email}
                                    </div>
                                  </TableCell>
                                  <TableCell className="px-2.5 py-2.5 whitespace-nowrap text-xs text-gray-700">
                                    {formatAdminDate(u.createdAt)}
                                  </TableCell>
                                  <TableCell className="px-2.5 py-2.5">
                                    <StatusBadge status={kycBadge.variant} label={kycBadge.label} />
                                  </TableCell>
                                  <TableCell className="px-2.5 py-2.5">
                                    <StatusBadge
                                      status={u.active ? "active" : "failed"}
                                      label={u.active ? "Active" : "Suspended"}
                                    />
                                  </TableCell>
                                  <TableCell className="px-2.5 py-2.5 text-right">
                                    <Link
                                      href={`/admin/users/${u.id}`}
                                      aria-label={`Inspect ${u.firstName} ${u.lastName}`}
                                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-150 bg-white text-gray-700 hover:bg-gray-50 hover:text-black focus-visible:outline-2 focus-visible:outline-brand-600"
                                    >
                                      <Eye className="h-4 w-4" aria-hidden="true" />
                                    </Link>
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      }
                      mobileCards={
                        <div className="space-y-3">
                          {recentUsers.map((u) => {
                            const kycBadge = mapAdminKycBadge(u.kycStatus);
                            return (
                              <Link
                                key={u.id}
                                href={`/admin/users/${u.id}`}
                                className="block rounded-xl border border-gray-100 bg-white p-3.5 transition-colors hover:bg-surface-subtle"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <p className="font-medium text-black">
                                      {u.firstName} {u.lastName}
                                    </p>
                                    <p className="text-xs text-gray-700">{u.email}</p>
                                  </div>
                                  <StatusBadge status={kycBadge.variant} label={kycBadge.label} />
                                </div>
                                <div className="mt-2 flex items-center justify-between text-xs text-gray-700">
                                  <span>Joined {formatAdminDate(u.createdAt)}</span>
                                  <span className="font-medium text-brand-700">Inspect →</span>
                                </div>
                              </Link>
                            );
                          })}
                        </div>
                      }
                    />
                  )}

                  <div className="mt-4 flex items-center justify-between text-xs text-gray-700">
                    <span>
                      Showing {recentUsers.length} of {(overview.totalUsers ?? 0).toLocaleString("en-NG")}{" "}
                      registered users
                    </span>
                    <Link
                      href="/admin/users"
                      className="inline-flex items-center gap-1 font-medium text-brand-700 hover:underline"
                    >
                      View Full List
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <CardTitle>Recent Salary Payments</CardTitle>
                  <div className="w-full sm:w-52">
                    <SearchInput
                      aria-label="Search recent salary payments"
                      placeholder="Search"
                      value={paymentQuery}
                      onChange={(e) => setPaymentQuery(e.target.value)}
                    />
                  </div>
                </CardHeader>
                <CardContent>
                  {recentPayments.length === 0 ? (
                    <EmptyState
                      title="No salary deposits recorded"
                      description="Confirmed Paystack pay-ins and admin test salary deposits will appear here."
                      action={
                        <Button variant="brandOutline" size="sm" asChild>
                          <Link href="/admin/pay-in">Run Test Pay-In</Link>
                        </Button>
                      }
                    />
                  ) : (
                    <ResponsiveDataView
                      desktopTable={
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="px-2.5">Customer</TableHead>
                              <TableHead className="px-2.5">Pay ID</TableHead>
                              <TableHead className="px-2.5">Status</TableHead>
                              <TableHead className="px-2.5 text-right">Amount</TableHead>
                              <TableHead className="px-2.5 text-right">Action</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {recentPayments.map((p) => {
                              const statusBadge = mapAdminOperationBadge(p.status);
                              return (
                                <TableRow key={p.depositId}>
                                  <TableCell className="px-2.5 py-2.5">
                                    <div className="flex items-center gap-2">
                                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                                        <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
                                      </span>
                                      <div className="min-w-0">
                                        <div className="max-w-[110px] truncate font-medium text-black">
                                          {p.userName}
                                        </div>
                                        <div className="max-w-[110px] truncate text-xs text-gray-700">
                                          {p.userEmail}
                                        </div>
                                      </div>
                                    </div>
                                  </TableCell>
                                  <TableCell className="px-2.5 py-2.5 font-mono text-xs whitespace-nowrap text-gray-850">
                                    {p.payId}
                                  </TableCell>
                                  <TableCell className="px-2.5 py-2.5">
                                    <StatusBadge
                                      status={statusBadge.variant}
                                      label={statusBadge.label}
                                    />
                                  </TableCell>
                                  <TableCell className="tabular-money px-2.5 py-2.5 text-right font-semibold whitespace-nowrap text-brand-700">
                                    {formatKoboToNaira(p.amountMinor ?? 0, {
                                      currency: p.currencyCode ?? "NGN",
                                      showDecimals: false,
                                    })}
                                  </TableCell>
                                  <TableCell className="px-2.5 py-2.5 text-right">
                                    <Link
                                      href={`/admin/users/${p.userId}`}
                                      aria-label={`Inspect payment for ${p.userName}`}
                                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-150 bg-white text-gray-700 hover:bg-gray-50 hover:text-black focus-visible:outline-2 focus-visible:outline-brand-600"
                                    >
                                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                                    </Link>
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      }
                      mobileCards={
                        <div className="space-y-3">
                          {recentPayments.map((p) => {
                            const statusBadge = mapAdminOperationBadge(p.status);
                            return (
                              <Link
                                key={p.depositId}
                                href={`/admin/users/${p.userId}`}
                                className="block rounded-xl border border-gray-100 bg-white p-3.5 transition-colors hover:bg-surface-subtle"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <p className="font-medium text-black">{p.userName}</p>
                                    <p className="font-mono text-xs text-gray-700">{p.payId}</p>
                                  </div>
                                  <span className="tabular-money font-semibold text-brand-700">
                                    {formatKoboToNaira(p.amountMinor ?? 0, {
                                      currency: p.currencyCode ?? "NGN",
                                      showDecimals: false,
                                    })}
                                  </span>
                                </div>
                                <div className="mt-2 flex items-center justify-between text-xs text-gray-700">
                                  <StatusBadge
                                    status={statusBadge.variant}
                                    label={statusBadge.label}
                                  />
                                  <span>{formatAdminDate(p.receivedAt)}</span>
                                </div>
                              </Link>
                            );
                          })}
                        </div>
                      }
                    />
                  )}

                  <div className="mt-4 flex items-center justify-between text-xs text-gray-700">
                    <span>Showing {recentPayments.length} recent salary credits</span>
                    <Link
                      href="/admin/transactions"
                      className="inline-flex items-center gap-1 font-medium text-brand-700 hover:underline"
                    >
                      View Full Ledger
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </div>
          </SurfaceFrame>
        </>
      )}
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <AdminPortalShell>
      {(admin) => <AdminOverviewContent adminName={admin.firstName ?? "Admin"} />}
    </AdminPortalShell>
  );
}
