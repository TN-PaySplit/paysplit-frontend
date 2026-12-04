"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { TopNav } from "@/components/layout/top-nav";
import { ErrorBanner, LoadingSkeleton } from "@/components/shared/state-primitives";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, SurfaceFrame } from "@/components/ui/card";
import { useAdminLogout, useCurrentAdmin } from "@/features/auth/hooks";
import { ApiError } from "@/lib/api/problem-detail";

export default function AdminDashboardPage() {
  const router = useRouter();
  const { data: admin, isLoading, error, refetch } = useCurrentAdmin();
  const logoutMutation = useAdminLogout();

  useEffect(() => {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
      router.replace("/admin/login");
    }
  }, [error, router]);

  const handleLogout = async () => {
    await logoutMutation.mutateAsync();
    router.replace("/admin/login");
  };

  if (isLoading || (error instanceof ApiError && (error.status === 401 || error.status === 403))) {
    return (
      <div className="min-h-screen bg-white">
        <TopNav portal="admin" userName="Admin" />
        <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
          <LoadingSkeleton rows={4} label="Loading PaySplit Admin Console" />
        </main>
      </div>
    );
  }

  if (error || !admin) {
    return (
      <div className="min-h-screen bg-white">
        <TopNav portal="admin" userName="Admin" />
        <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
          <ErrorBanner
            title="Unable to load admin console"
            message={error instanceof Error ? error.message : "Failed to load admin profile"}
            onRetry={() => refetch()}
          />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white pb-12">
      <TopNav portal="admin" userName={admin.firstName ?? "Admin"} />

      <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title={`Welcome, ${admin.firstName ?? "Admin"}!`}
          subtitle={`Signed in as ${admin.email}`}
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
              <div className="flex items-center justify-between gap-2">
                <CardTitle>Admin Operations Console</CardTitle>
                <StatusBadge status="active" label="Authenticated" />
              </div>
              <CardDescription>
                Platform metrics, user verification review, and test salary pay-in controls are
                implemented in Slice 6.6.
              </CardDescription>
            </CardHeader>
            <CardContent />
          </Card>
        </SurfaceFrame>
      </main>
    </div>
  );
}
