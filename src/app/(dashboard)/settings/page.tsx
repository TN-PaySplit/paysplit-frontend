"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Download, KeyRound, Shield, UserCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { CustomerTopNav } from "@/components/layout/customer-top-nav";
import { PageHeader } from "@/components/layout/page-header";
import { MobileBottomNav } from "@/components/layout/top-nav";
import { ErrorBanner, LoadingSkeleton } from "@/components/shared/state-primitives";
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
import { SegmentedTabs } from "@/components/ui/tabs";
import { useCurrentUser, useLogout } from "@/features/auth/hooks";
import {
  useNotificationPreferences,
  useUpdateNotificationPreferences,
  type NotificationPreference,
} from "@/features/notifications/hooks";
import { SalarySetupModal } from "@/features/onboarding/components/salary-setup-modal";
import {
  downloadUserDataExport,
  useChangePassword,
  useProfileSettings,
  useUpdateProfileSettings,
  type ProfileSettings,
} from "@/features/settings/hooks";
import {
  changePasswordSchema,
  profileSettingsSchema,
  TIMEZONE_OPTIONS,
  type ChangePasswordFormValues,
  type ProfileSettingsFormValues,
} from "@/features/settings/schemas";
import { ApiError } from "@/lib/api/problem-detail";
import { formatKoboToNaira } from "@/lib/money";

function ProfileFormSection({ profile }: { profile: ProfileSettings }) {
  const updateProfile = useUpdateProfileSettings();
  const [savedNotice, setSavedNotice] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileSettingsFormValues>({
    resolver: zodResolver(profileSettingsSchema),
    defaultValues: {
      firstName: profile.firstName ?? "",
      lastName: profile.lastName ?? "",
      phoneNumber: profile.phoneNumber ?? "",
      timezone: profile.timezone ?? "Africa/Lagos",
    },
  });

  const onSubmit = async (values: ProfileSettingsFormValues) => {
    setSavedNotice(false);
    try {
      await updateProfile.mutateAsync({
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        phoneNumber: values.phoneNumber?.trim() || undefined,
        timezone: values.timezone,
      });
      setSavedNotice(true);
    } catch {
      // Inline error handled below.
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Personal Details & Preferences</CardTitle>
        <CardDescription>
          Update your display name, contact number, and timezone used for payday reminders.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {savedNotice ? (
            <div
              role="status"
              className="border-success-accent/30 bg-success-bg text-success-text rounded-xl border px-3.5 py-2.5 text-sm font-medium"
            >
              Profile settings updated.
            </div>
          ) : null}

          {updateProfile.isError ? (
            <ErrorBanner
              message={
                updateProfile.error instanceof ApiError
                  ? updateProfile.error.message
                  : "Unable to save profile settings."
              }
            />
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="settings-first-name">First Name</Label>
              <Input
                id="settings-first-name"
                className="mt-1.5"
                aria-invalid={Boolean(errors.firstName)}
                {...register("firstName")}
              />
              <FormFieldError message={errors.firstName?.message} />
            </div>

            <div>
              <Label htmlFor="settings-last-name">Last Name</Label>
              <Input
                id="settings-last-name"
                className="mt-1.5"
                aria-invalid={Boolean(errors.lastName)}
                {...register("lastName")}
              />
              <FormFieldError message={errors.lastName?.message} />
            </div>

            <div>
              <Label htmlFor="settings-email">Email Address</Label>
              <Input
                id="settings-email"
                value={profile.email ?? ""}
                disabled
                className="mt-1.5 bg-gray-50"
              />
            </div>

            <div>
              <Label htmlFor="settings-phone">Phone Number</Label>
              <Input
                id="settings-phone"
                className="mt-1.5"
                placeholder="+2348034567890"
                aria-invalid={Boolean(errors.phoneNumber)}
                {...register("phoneNumber")}
              />
              <FormFieldError message={errors.phoneNumber?.message} />
            </div>

            <div>
              <Label htmlFor="settings-timezone">Timezone</Label>
              <select
                id="settings-timezone"
                className="mt-1.5 flex h-11 w-full rounded-[10px] border border-input-border bg-white px-3.5 text-sm text-black focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
                {...register("timezone")}
              >
                {TIMEZONE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <FormFieldError message={errors.timezone?.message} />
            </div>

            <div className="flex flex-col justify-end">
              <div className="flex items-center justify-between rounded-xl border border-gray-100 bg-surface-subtle px-4 py-3">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-gray-800">
                  <UserCheck className="h-4 w-4 text-brand-700" aria-hidden="true" />
                  KYC Verification
                </span>
                <StatusBadge
                  status={profile.kycStatus === "APPROVED" ? "approved" : "pending"}
                  label={profile.kycStatus}
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={updateProfile.isPending}
            >
              Save Profile Changes
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function NotificationPrefsSection({ prefs }: { prefs: NotificationPreference }) {
  const updatePrefs = useUpdateNotificationPreferences();
  const [savedNotice, setSavedNotice] = useState(false);
  const [state, setState] = useState({
    emailSalaryReceived: Boolean(prefs.emailSalaryReceived ?? true),
    emailSplitCompleted: Boolean(prefs.emailSplitCompleted ?? true),
    emailTransferFailed: Boolean(prefs.emailTransferFailed ?? true),
    emailPaydayReminder: Boolean(prefs.emailPaydayReminder ?? true),
    emailMonthlySummary: Boolean(prefs.emailMonthlySummary ?? true),
    inAppEnabled: Boolean(prefs.inAppEnabled ?? true),
  });

  const toggleItems = [
    {
      key: "inAppEnabled",
      label: "In-App Notifications",
      desc: "Show real-time salary deposit, split, and payout alerts in your header bell and hero stack.",
    },
    {
      key: "emailSalaryReceived",
      label: "Salary Deposit Emails",
      desc: "Receive confirmation emails whenever Paystack confirms a credit to your salary account.",
    },
    {
      key: "emailSplitCompleted",
      label: "Split Execution Summaries",
      desc: "Receive an allocation summary email after automatic or manual Run Now splits.",
    },
    {
      key: "emailTransferFailed",
      label: "Failed Payout Alerts",
      desc: "Immediate notification if an external beneficiary transfer fails and reverses.",
    },
    {
      key: "emailPaydayReminder",
      label: "Expected Payday Reminders",
      desc: "Reminder 2 days before your expected monthly payday to review active split rules.",
    },
    {
      key: "emailMonthlySummary",
      label: "Monthly Split Recap",
      desc: "Receive a monthly digest summarizing salary allocations across your destinations.",
    },
  ] as const;

  const handleSave = async () => {
    setSavedNotice(false);
    try {
      await updatePrefs.mutateAsync(state);
      setSavedNotice(true);
    } catch {
      // Inline error handled below.
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Notification Preferences</CardTitle>
        <CardDescription>
          Control which transactional emails and in-app alerts PaySplit sends you.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {savedNotice ? (
          <div
            role="status"
            className="border-success-accent/30 bg-success-bg text-success-text rounded-xl border px-3.5 py-2.5 text-sm font-medium"
          >
            Notification preferences saved.
          </div>
        ) : null}

        {updatePrefs.isError ? (
          <ErrorBanner
            message={
              updatePrefs.error instanceof ApiError
                ? updatePrefs.error.message
                : "Could not save notification preferences."
            }
          />
        ) : null}

        <div className="divide-y divide-gray-100 rounded-xl border border-gray-100 bg-white">
          {toggleItems.map((item) => (
            <label
              key={item.key}
              className="flex cursor-pointer items-start justify-between gap-4 p-4 hover:bg-surface-subtle"
            >
              <div>
                <p className="text-sm font-semibold text-black">{item.label}</p>
                <p className="mt-0.5 text-xs text-gray-700">{item.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={state[item.key]}
                onChange={(e) =>
                  setState((prev) => ({ ...prev, [item.key]: e.target.checked }))
                }
                className="mt-1 h-4 w-4 shrink-0 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
              />
            </label>
          ))}
        </div>

        <div className="flex justify-end">
          <Button
            type="button"
            variant="primary"
            size="md"
            isLoading={updatePrefs.isPending}
            onClick={() => void handleSave()}
          >
            Save Preferences
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const meQuery = useCurrentUser();
  const profileQuery = useProfileSettings(Boolean(meQuery.data));
  const prefsQuery = useNotificationPreferences(Boolean(meQuery.data));
  const changePassword = useChangePassword();
  const logout = useLogout();

  const [activeTab, setActiveTab] = useState<
    "profile" | "salary" | "notifications" | "security"
  >("profile");
  const [salaryModalOpen, setSalaryModalOpen] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [exportingData, setExportingData] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const {
    register: registerPwd,
    handleSubmit: handlePwdSubmit,
    reset: resetPwd,
    formState: { errors: pwdErrors },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  useEffect(() => {
    if (meQuery.isError) {
      router.replace("/login?next=/settings");
    }
  }, [meQuery.isError, router]);

  if (meQuery.isLoading || profileQuery.isLoading || !meQuery.data) {
    return (
      <div className="min-h-screen bg-white">
        <CustomerTopNav userName="Loading..." />
        <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
          <LoadingSkeleton rows={5} label="Loading profile settings" />
        </main>
      </div>
    );
  }

  const user = meQuery.data;
  const profile = profileQuery.data;

  const onPasswordSubmit = async (values: ChangePasswordFormValues) => {
    setPasswordSuccess(null);
    try {
      const res = await changePassword.mutateAsync({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      setPasswordSuccess(res.message ?? "Password updated successfully.");
      resetPwd();
    } catch {
      // Inline error handled below.
    }
  };

  const handleExportJson = async () => {
    setExportingData(true);
    setExportError(null);
    try {
      await downloadUserDataExport();
    } catch (err) {
      setExportError(err instanceof ApiError ? err.message : "Failed to export data.");
    } finally {
      setExportingData(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout.mutateAsync();
    } catch {
      // ignore
    }
    router.replace("/login");
  };

  return (
    <div className="min-h-screen bg-white pb-24 md:pb-12">
      <CustomerTopNav userName={user.firstName ?? "Account"} />

      <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title="Profile & Settings"
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Settings" },
          ]}
          actions={
            <Button
              type="button"
              variant="outline"
              size="md"
              isLoading={logout.isPending}
              onClick={() => void handleLogout()}
            >
              Sign out
            </Button>
          }
        />

        {profileQuery.isError || !profile ? (
          <ErrorBanner
            message={
              profileQuery.error instanceof ApiError
                ? profileQuery.error.message
                : "Could not load your profile."
            }
            onRetry={() => void profileQuery.refetch()}
          />
        ) : (
          <SurfaceFrame className="space-y-6">
            <SegmentedTabs
              ariaLabel="Settings sections"
              value={activeTab}
              onChange={setActiveTab}
              options={[
                { value: "profile", label: "Profile" },
                { value: "salary", label: "Salary Schedule" },
                { value: "notifications", label: "Notifications" },
                { value: "security", label: "Security & Data" },
              ]}
            />

            {activeTab === "profile" ? (
              <ProfileFormSection key={profile.id} profile={profile} />
            ) : null}

            {activeTab === "salary" ? (
              <Card>
                <CardHeader>
                  <CardTitle>Salary Collection & Payday Schedule</CardTitle>
                  <CardDescription>
                    Manage your employer, expected salary baseline, and expected payday reminder.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {profile.salaryAccount ? (
                    <>
                      <div className="grid grid-cols-1 gap-4 rounded-xl border border-gray-100 bg-surface-subtle p-4 sm:grid-cols-3">
                        <div>
                          <p className="text-xs text-gray-700">Employer</p>
                          <p className="mt-1 text-sm font-semibold text-black">
                            {profile.salaryAccount.employerName ?? "Not configured"}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-700">Expected Monthly Salary</p>
                          <p className="tabular-money mt-1 text-sm font-semibold text-black">
                            {typeof profile.salaryAccount.expectedSalaryMinor === "number"
                              ? formatKoboToNaira(profile.salaryAccount.expectedSalaryMinor, {
                                  currency: profile.currencyCode ?? "NGN",
                                })
                              : "Not configured"}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-700">Expected Payday</p>
                          <p className="mt-1 text-sm font-semibold text-black">
                            {profile.salaryAccount.nextExpectedPayday
                              ? `${profile.salaryAccount.nextExpectedPayday} (Day ${profile.salaryAccount.expectedSalaryDay})`
                              : "Not configured"}
                          </p>
                        </div>
                      </div>

                      <Button
                        type="button"
                        variant="primary"
                        size="md"
                        onClick={() => setSalaryModalOpen(true)}
                      >
                        Edit Salary Schedule
                      </Button>
                    </>
                  ) : (
                    <p className="text-sm text-gray-700">
                      Complete KYC verification on your dashboard to provision your dedicated salary
                      account first.
                    </p>
                  )}
                </CardContent>
              </Card>
            ) : null}

            {activeTab === "notifications" ? (
              prefsQuery.isLoading ? (
                <LoadingSkeleton rows={4} label="Loading notification preferences" />
              ) : prefsQuery.isError || !prefsQuery.data ? (
                <ErrorBanner
                  message="Unable to load notification preferences."
                  onRetry={() => void prefsQuery.refetch()}
                />
              ) : (
                <NotificationPrefsSection
                  key={`prefs-${profile.id}`}
                  prefs={prefsQuery.data}
                />
              )
            ) : null}

            {activeTab === "security" ? (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <KeyRound className="h-4 w-4 text-brand-700" aria-hidden="true" />
                      Change Password
                    </CardTitle>
                    <CardDescription>
                      Updating your password revokes older refresh sessions automatically.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form
                      onSubmit={handlePwdSubmit(onPasswordSubmit)}
                      className="space-y-4"
                      noValidate
                    >
                      {passwordSuccess ? (
                        <div
                          role="status"
                          className="border-success-accent/30 bg-success-bg text-success-text rounded-xl border px-3.5 py-2.5 text-sm font-medium"
                        >
                          {passwordSuccess}
                        </div>
                      ) : null}

                      {changePassword.isError ? (
                        <ErrorBanner
                          message={
                            changePassword.error instanceof ApiError
                              ? changePassword.error.message
                              : "Could not update password."
                          }
                        />
                      ) : null}

                      <div>
                        <Label htmlFor="pwd-current">Current Password</Label>
                        <PasswordInput
                          id="pwd-current"
                          className="mt-1.5"
                          aria-invalid={Boolean(pwdErrors.currentPassword)}
                          {...registerPwd("currentPassword")}
                        />
                        <FormFieldError message={pwdErrors.currentPassword?.message} />
                      </div>

                      <div>
                        <Label htmlFor="pwd-new">New Password</Label>
                        <PasswordInput
                          id="pwd-new"
                          className="mt-1.5"
                          aria-invalid={Boolean(pwdErrors.newPassword)}
                          {...registerPwd("newPassword")}
                        />
                        <FormFieldError message={pwdErrors.newPassword?.message} />
                      </div>

                      <div>
                        <Label htmlFor="pwd-confirm">Confirm New Password</Label>
                        <PasswordInput
                          id="pwd-confirm"
                          className="mt-1.5"
                          aria-invalid={Boolean(pwdErrors.confirmPassword)}
                          {...registerPwd("confirmPassword")}
                        />
                        <FormFieldError message={pwdErrors.confirmPassword?.message} />
                      </div>

                      <Button
                        type="submit"
                        variant="primary"
                        size="md"
                        isLoading={changePassword.isPending}
                      >
                        Update Password
                      </Button>
                    </form>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Shield className="h-4 w-4 text-brand-700" aria-hidden="true" />
                      Personal Data Export
                    </CardTitle>
                    <CardDescription>
                      Download a structured JSON copy of your PaySplit profile, wallets, masked
                      beneficiaries, split rules, split history, and notifications.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {exportError ? <ErrorBanner message={exportError} /> : null}
                    <Button
                      type="button"
                      variant="outline"
                      size="md"
                      isLoading={exportingData}
                      onClick={() => void handleExportJson()}
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      Export My Data (JSON)
                    </Button>
                  </CardContent>
                </Card>
              </div>
            ) : null}
          </SurfaceFrame>
        )}
      </main>

      <SalarySetupModal
        open={salaryModalOpen}
        onClose={() => setSalaryModalOpen(false)}
        defaultEmployer={profile?.salaryAccount?.employerName}
        defaultSalaryMinor={profile?.salaryAccount?.expectedSalaryMinor}
        defaultSalaryDay={profile?.salaryAccount?.expectedSalaryDay}
      />

      <MobileBottomNav />
    </div>
  );
}
