"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, LogOut, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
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
import { FormFieldError, Input, Label, PasswordInput } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useAdminSystemStatus,
  useChangeAdminPassword,
  useUpdateAdminProfile,
} from "@/features/admin/hooks";
import { formatAdminDateTime, mapAdminOperationBadge } from "@/features/admin/utils";
import { useAdminLogout, type UserProfile } from "@/features/auth/hooks";
import {
  changePasswordSchema,
  profileSettingsSchema,
  TIMEZONE_OPTIONS,
  type ChangePasswordFormValues,
  type ProfileSettingsFormValues,
} from "@/features/settings/schemas";
import { ApiError } from "@/lib/api/problem-detail";

function AdminSettingsContent({ admin }: { admin: UserProfile }) {
  const router = useRouter();
  const logoutMutation = useAdminLogout();
  const updateProfileMutation = useUpdateAdminProfile();
  const changePasswordMutation = useChangeAdminPassword();
  const systemStatusQuery = useAdminSystemStatus();

  const [profileSavedMsg, setProfileSavedMsg] = React.useState<string | null>(null);
  const [passwordSavedMsg, setPasswordSavedMsg] = React.useState<string | null>(null);

  const profileForm = useForm<ProfileSettingsFormValues>({
    resolver: zodResolver(profileSettingsSchema),
    defaultValues: {
      firstName: admin.firstName ?? "",
      lastName: admin.lastName ?? "",
      phoneNumber: admin.phoneNumber ?? "",
      timezone: admin.timezone ?? "Africa/Lagos",
    },
  });

  const passwordForm = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const handleLogout = async () => {
    await logoutMutation.mutateAsync();
    router.replace("/admin/login");
  };

  const onSaveProfile = async (values: ProfileSettingsFormValues) => {
    setProfileSavedMsg(null);
    try {
      await updateProfileMutation.mutateAsync({
        firstName: values.firstName,
        lastName: values.lastName,
        phoneNumber: values.phoneNumber || undefined,
        timezone: values.timezone,
      });
      setProfileSavedMsg("Administrator profile updated.");
    } catch {
      // Displayed via updateProfileMutation.error
    }
  };

  const onSavePassword = async (values: ChangePasswordFormValues) => {
    setPasswordSavedMsg(null);
    try {
      const res = await changePasswordMutation.mutateAsync({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      passwordForm.reset();
      setPasswordSavedMsg(res.message ?? "Password changed successfully.");
    } catch {
      // Displayed via changePasswordMutation.error
    }
  };

  const sys = systemStatusQuery.data;
  const webhooks = sys?.recentWebhooks ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Settings"
        subtitle={`Manage administrator credentials for ${admin.email} and monitor integration readiness.`}
        actions={
          <Button
            variant="outline"
            size="md"
            isLoading={logoutMutation.isPending}
            onClick={handleLogout}
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </Button>
        }
      />

      <SurfaceFrame>
        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Administrator Profile</CardTitle>
              <CardDescription>
                Updates apply strictly to the isolated administrator session.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={profileForm.handleSubmit(onSaveProfile)}
                noValidate
                className="space-y-4"
              >
                {updateProfileMutation.error instanceof ApiError ? (
                  <ErrorBanner
                    title="Profile update failed"
                    message={updateProfileMutation.error.message}
                  />
                ) : null}

                {profileSavedMsg ? (
                  <div
                    role="status"
                    className="flex items-center gap-2 rounded-xl border border-success-accent/30 bg-success-bg px-3.5 py-2.5 text-sm font-medium text-success-text"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{profileSavedMsg}</span>
                  </div>
                ) : null}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="admin-prof-first">First Name</Label>
                    <Input
                      id="admin-prof-first"
                      className="mt-1.5"
                      {...profileForm.register("firstName")}
                    />
                    <FormFieldError message={profileForm.formState.errors.firstName?.message} />
                  </div>
                  <div>
                    <Label htmlFor="admin-prof-last">Last Name</Label>
                    <Input
                      id="admin-prof-last"
                      className="mt-1.5"
                      {...profileForm.register("lastName")}
                    />
                    <FormFieldError message={profileForm.formState.errors.lastName?.message} />
                  </div>
                </div>

                <div>
                  <Label htmlFor="admin-prof-phone">Phone Number</Label>
                  <Input
                    id="admin-prof-phone"
                    placeholder="+2348000000000"
                    className="mt-1.5"
                    {...profileForm.register("phoneNumber")}
                  />
                  <FormFieldError message={profileForm.formState.errors.phoneNumber?.message} />
                </div>

                <div>
                  <Label htmlFor="admin-prof-tz">Timezone</Label>
                  <select
                    id="admin-prof-tz"
                    className="mt-1.5 flex h-11 w-full rounded-xl border border-gray-200 bg-white px-3.5 text-sm text-black focus:border-brand-600 focus:outline-none"
                    {...profileForm.register("timezone")}
                  >
                    {TIMEZONE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  isLoading={updateProfileMutation.isPending}
                >
                  Save Profile Changes
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Change Password</CardTitle>
              <CardDescription>
                Enforces BCrypt-12 verification and revokes prior admin refresh tokens.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={passwordForm.handleSubmit(onSavePassword)}
                noValidate
                className="space-y-4"
              >
                {changePasswordMutation.error instanceof ApiError ? (
                  <ErrorBanner
                    title="Password change failed"
                    message={changePasswordMutation.error.message}
                  />
                ) : null}

                {passwordSavedMsg ? (
                  <div
                    role="status"
                    className="flex items-center gap-2 rounded-xl border border-success-accent/30 bg-success-bg px-3.5 py-2.5 text-sm font-medium text-success-text"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{passwordSavedMsg}</span>
                  </div>
                ) : null}

                <div>
                  <Label htmlFor="admin-curr-pw">Current Password</Label>
                  <div className="mt-1.5">
                    <PasswordInput
                      id="admin-curr-pw"
                      autoComplete="current-password"
                      {...passwordForm.register("currentPassword")}
                    />
                  </div>
                  <FormFieldError
                    message={passwordForm.formState.errors.currentPassword?.message}
                  />
                </div>

                <div>
                  <Label htmlFor="admin-new-pw">New Password</Label>
                  <div className="mt-1.5">
                    <PasswordInput
                      id="admin-new-pw"
                      autoComplete="new-password"
                      {...passwordForm.register("newPassword")}
                    />
                  </div>
                  <FormFieldError message={passwordForm.formState.errors.newPassword?.message} />
                </div>

                <div>
                  <Label htmlFor="admin-confirm-pw">Confirm New Password</Label>
                  <div className="mt-1.5">
                    <PasswordInput
                      id="admin-confirm-pw"
                      autoComplete="new-password"
                      {...passwordForm.register("confirmPassword")}
                    />
                  </div>
                  <FormFieldError
                    message={passwordForm.formState.errors.confirmPassword?.message}
                  />
                </div>

                <Button
                  type="submit"
                  variant="brandOutline"
                  size="md"
                  isLoading={changePasswordMutation.isPending}
                >
                  Update Admin Password
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        <Card id="operations" className="mt-5">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle>Platform Integration Readiness &amp; Webhook Health</CardTitle>
                <CardDescription>
                  Read-only operational indicators (provider keys remain strictly server-side).
                </CardDescription>
              </div>
              <ShieldCheck className="h-5 w-5 text-brand-700" aria-hidden="true" />
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            {systemStatusQuery.isLoading ? (
              <LoadingSkeleton rows={3} label="Loading system integration status" />
            ) : systemStatusQuery.error || !sys ? (
              <ErrorBanner
                title="Unable to load system status"
                message={
                  systemStatusQuery.error instanceof Error
                    ? systemStatusQuery.error.message
                    : "Failed to check system status"
                }
                onRetry={() => systemStatusQuery.refetch()}
              />
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="flex items-center justify-between rounded-xl border border-gray-100 bg-surface-subtle p-3.5 text-sm">
                    <span className="font-medium text-black">Paystack Sandbox</span>
                    <StatusBadge
                      status={sys.paystackConfigured ? "active" : "paused"}
                      label={sys.paystackConfigured ? "Configured" : "Simulation"}
                    />
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-gray-100 bg-surface-subtle p-3.5 text-sm">
                    <span className="font-medium text-black">Dojah Verification</span>
                    <StatusBadge
                      status={sys.dojahConfigured ? "active" : "paused"}
                      label={sys.dojahConfigured ? "Configured" : "Sandbox Mock"}
                    />
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-gray-100 bg-surface-subtle p-3.5 text-sm">
                    <span className="font-medium text-black">Resend Email</span>
                    <StatusBadge
                      status={sys.resendConfigured ? "active" : "paused"}
                      label={sys.resendConfigured ? "Configured" : "Console Log"}
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-4">
                  <div className="rounded-xl border border-gray-100 bg-white p-3 text-xs">
                    <p className="text-gray-700">Default Currency / TZ</p>
                    <p className="mt-1 font-semibold text-black">
                      {sys.defaultCurrency} • {sys.defaultTimezone}
                    </p>
                  </div>
                  <div className="rounded-xl border border-gray-100 bg-white p-3 text-xs">
                    <p className="text-gray-700">Total Webhooks</p>
                    <p className="tabular-money mt-1 text-base font-bold text-black">
                      {sys.totalWebhooks ?? 0}
                    </p>
                  </div>
                  <div className="rounded-xl border border-gray-100 bg-white p-3 text-xs">
                    <p className="text-gray-700">Failed Webhooks</p>
                    <p className="tabular-money mt-1 text-base font-bold text-black">
                      {sys.failedWebhooks ?? 0}
                    </p>
                  </div>
                  <div className="rounded-xl border border-gray-100 bg-white p-3 text-xs">
                    <p className="text-gray-700">Pending / Failed Transfers</p>
                    <p className="tabular-money mt-1 text-base font-bold text-black">
                      {(sys.pendingTransfers ?? 0) + (sys.failedTransfers ?? 0)}
                    </p>
                  </div>
                </div>

                {webhooks.length === 0 ? (
                  <EmptyState
                    title="No webhook events received yet"
                    description="Incoming Paystack charge and transfer settlement webhooks appear here for triage."
                  />
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Provider</TableHead>
                        <TableHead>Event Type</TableHead>
                        <TableHead>Event ID</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Received</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {webhooks.map((wh) => {
                        const badge = mapAdminOperationBadge(wh.status);
                        return (
                          <TableRow key={wh.id}>
                            <TableCell className="font-medium text-black">{wh.provider}</TableCell>
                            <TableCell>{wh.eventType}</TableCell>
                            <TableCell className="font-mono text-xs text-gray-700">
                              {wh.providerEventId}
                            </TableCell>
                            <TableCell>
                              <StatusBadge status={badge.variant} label={badge.label} />
                            </TableCell>
                            <TableCell className="whitespace-nowrap text-xs text-gray-700">
                              {formatAdminDateTime(wh.receivedAt)}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </SurfaceFrame>
    </div>
  );
}

export default function AdminSettingsPage() {
  return <AdminPortalShell>{(admin) => <AdminSettingsContent admin={admin} />}</AdminPortalShell>;
}
