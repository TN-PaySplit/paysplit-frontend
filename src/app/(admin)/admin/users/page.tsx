"use client";

import * as React from "react";
import Link from "next/link";
import { Eye } from "lucide-react";
import { AdminPortalShell } from "@/components/layout/admin-portal-shell";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState, ErrorBanner, LoadingSkeleton } from "@/components/shared/state-primitives";
import { StatusBadge } from "@/components/ui/badge";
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
import { useAdminUsers } from "@/features/admin/hooks";
import { formatAdminDate, mapAdminKycBadge } from "@/features/admin/utils";
import { formatKoboToNaira } from "@/lib/money";

function AdminUsersContent() {
  const [search, setSearch] = React.useState("");
  const [kycStatus, setKycStatus] = React.useState("ALL");
  const [accountStatus, setAccountStatus] = React.useState("ALL");
  const [page, setPage] = React.useState(0);

  const usersQuery = useAdminUsers({
    search,
    kycStatus,
    accountStatus,
    page,
    size: 10,
  });

  const data = usersQuery.data;
  const items = data?.items ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manage Users"
        subtitle="Inspect customer KYC compliance, provisioned salary accounts, destinations, and account status."
      />

      <SurfaceFrame>
        <Card>
          <CardHeader className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle>Registered Customers</CardTitle>
              <div className="w-full sm:w-72">
                <SearchInput
                  aria-label="Search customers by name or email"
                  placeholder="Search name or email..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(0);
                  }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <SegmentedTabs
                ariaLabel="Filter by KYC verification status"
                value={kycStatus}
                onChange={(val) => {
                  setKycStatus(val);
                  setPage(0);
                }}
                options={[
                  { value: "ALL", label: "All KYC" },
                  { value: "APPROVED", label: "Verified" },
                  { value: "PENDING_REVIEW", label: "Pending Review" },
                  { value: "REJECTED", label: "Rejected" },
                  { value: "NOT_STARTED", label: "Not Started" },
                ]}
              />

              <SegmentedTabs
                ariaLabel="Filter by account status"
                value={accountStatus}
                onChange={(val) => {
                  setAccountStatus(val);
                  setPage(0);
                }}
                options={[
                  { value: "ALL", label: "All Accounts" },
                  { value: "ACTIVE", label: "Active" },
                  { value: "SUSPENDED", label: "Suspended" },
                ]}
              />
            </div>
          </CardHeader>

          <CardContent>
            {usersQuery.isLoading ? (
              <LoadingSkeleton rows={5} label="Loading customer directory" />
            ) : usersQuery.error ? (
              <ErrorBanner
                title="Unable to load customers"
                message={
                  usersQuery.error instanceof Error
                    ? usersQuery.error.message
                    : "Failed to fetch customer list"
                }
                onRetry={() => usersQuery.refetch()}
              />
            ) : items.length === 0 ? (
              <EmptyState
                title="No users match those filters"
                description="Try clearing the search query or switching KYC and account status filters."
              />
            ) : (
              <>
                <ResponsiveDataView
                  desktopTable={
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Customer</TableHead>
                          <TableHead>KYC Status</TableHead>
                          <TableHead>Account</TableHead>
                          <TableHead>Salary DVA</TableHead>
                          <TableHead>Setup</TableHead>
                          <TableHead className="text-right">Total Received</TableHead>
                          <TableHead className="text-right">Action</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {items.map((u) => {
                          const kycBadge = mapAdminKycBadge(u.kycStatus);
                          return (
                            <TableRow key={u.id}>
                              <TableCell>
                                <div className="font-medium text-black">
                                  {u.firstName} {u.lastName}
                                </div>
                                <div className="text-xs text-gray-700">
                                  {u.email} • Joined {formatAdminDate(u.createdAt)}
                                </div>
                              </TableCell>
                              <TableCell>
                                <StatusBadge status={kycBadge.variant} label={kycBadge.label} />
                              </TableCell>
                              <TableCell>
                                <StatusBadge
                                  status={u.active ? "active" : "failed"}
                                  label={u.active ? "Active" : "Suspended"}
                                />
                              </TableCell>
                              <TableCell className="text-xs text-gray-850">
                                {u.hasSalaryAccount ? (
                                  <div>
                                    <div className="font-medium text-black">{u.salaryBankName}</div>
                                    <div>{u.maskedSalaryAccountNumber}</div>
                                  </div>
                                ) : (
                                  <span className="text-gray-700">Not provisioned</span>
                                )}
                              </TableCell>
                              <TableCell className="text-xs text-gray-700">
                                {u.walletCount ?? 0} wallets • {u.beneficiaryCount ?? 0} beneficiaries
                                • {u.activeRuleCount ?? 0} rules
                              </TableCell>
                              <TableCell className="tabular-money text-right font-semibold text-black">
                                {formatKoboToNaira(u.totalSalaryReceivedMinor ?? 0, {
                                  showDecimals: false,
                                })}
                              </TableCell>
                              <TableCell className="text-right">
                                <Link
                                  href={`/admin/users/${u.id}`}
                                  aria-label={`View details for ${u.firstName} ${u.lastName}`}
                                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-gray-150 bg-white px-2.5 text-xs font-medium text-gray-850 hover:bg-gray-50 hover:text-black focus-visible:outline-2 focus-visible:outline-brand-600"
                                >
                                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                  Inspect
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
                      {items.map((u) => {
                        const kycBadge = mapAdminKycBadge(u.kycStatus);
                        return (
                          <Link
                            key={u.id}
                            href={`/admin/users/${u.id}`}
                            className="block rounded-xl border border-gray-100 bg-white p-4"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="font-semibold text-black">
                                  {u.firstName} {u.lastName}
                                </p>
                                <p className="text-xs text-gray-700">{u.email}</p>
                              </div>
                              <StatusBadge
                                status={u.active ? "active" : "failed"}
                                label={u.active ? "Active" : "Suspended"}
                              />
                            </div>
                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-700">
                              <StatusBadge status={kycBadge.variant} label={kycBadge.label} />
                              <span className="tabular-money font-semibold text-black">
                                {formatKoboToNaira(u.totalSalaryReceivedMinor ?? 0, {
                                  showDecimals: false,
                                })}
                              </span>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  }
                />

                <Pagination
                  page={(data?.page ?? 0) + 1}
                  totalPages={data?.totalPages ?? 1}
                  showingCount={items.length}
                  totalCount={data?.totalElements ?? items.length}
                  entityLabel="users"
                  onPageChange={(nextOneBased) => setPage(nextOneBased - 1)}
                />
              </>
            )}
          </CardContent>
        </Card>
      </SurfaceFrame>
    </div>
  );
}

export default function AdminUsersPage() {
  return <AdminPortalShell>{() => <AdminUsersContent />}</AdminPortalShell>;
}
