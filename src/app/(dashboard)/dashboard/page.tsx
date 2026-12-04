"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { MobileBottomNav, TopNav } from "@/components/layout/top-nav";
import { PageHeader } from "@/components/layout/page-header";
import { ErrorBanner, LoadingSkeleton } from "@/components/shared/state-primitives";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, SurfaceFrame } from "@/components/ui/card";
import { useCurrentUser, useLogout } from "@/features/auth/hooks";
import { ApiError } from "@/lib/api/problem-detail";

export default function CustomerDashboardPage() {
  const router = useRouter();
  const { data: user, isLoading, error, refetch } = useCurrentUser();
  const logoutMutation = useLogout();

  useEffect(() => {
    if (error instanceof ApiError && error.status === 401) {
      router.replace("/login");
    }
  }, [error, router]);

  const handleLogout = async () => {
    await logoutMutation.mutateAsync();
    router.replace("/login");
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

  return (
    <div className="min-h-screen bg-white pb-24 md:pb-12">
      <TopNav portal="customer" userName={user.firstName ?? "Account"} />

      <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title={`Good day, ${user.firstName ?? "there"}!`}
          subtitle={user.email}
          actions={
            <Button
              variant="outline"
              size="md"
              isLoading={logoutMutation.isPending}
              onClick={handleLogout}
            >
              Sign out
            </Button>
          }
        />

        <SurfaceFrame>
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>Onboarding &amp; Verification Status</CardTitle>
                <StatusBadge status="action_required" label={user.kycStatus ?? "NOT_STARTED"} />
              </div>
              <CardDescription>
                Complete your profile setup and identity verification to unlock your dedicated
                salary collection account and automatic split executions.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Button variant="primary" size="md" asChild>
                <Link href="/onboarding/profile">Complete KYC</Link>
              </Button>
            </CardContent>
          </Card>
        </SurfaceFrame>
      </main>

      <MobileBottomNav />
    </div>
  );
}
