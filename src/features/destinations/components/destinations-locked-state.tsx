import Link from "next/link";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, SurfaceFrame } from "@/components/ui/card";

interface DestinationsLockedStateProps {
  kycStatus?: string;
  salaryProvisioned?: boolean;
}

export function DestinationsLockedState({
  kycStatus,
  salaryProvisioned,
}: DestinationsLockedStateProps) {
  const needsKyc = kycStatus !== "APPROVED";
  const href = needsKyc
    ? kycStatus === "IN_PROGRESS"
      ? "/onboarding/liveness"
      : "/onboarding/profile"
    : "/dashboard";
  const ctaLabel = needsKyc
    ? kycStatus === "IN_PROGRESS"
      ? "Complete Liveness"
      : "Complete KYC Onboarding"
    : salaryProvisioned
      ? "Return to Dashboard"
      : "Provision Salary Account";

  return (
    <SurfaceFrame>
      <Card>
        <CardContent className="flex flex-col items-center justify-center px-6 py-14 text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-semibold text-black">
            Complete Onboarding to Unlock Destinations
          </h2>
          <p className="mt-2 max-w-md text-sm text-gray-700">
            {needsKyc
              ? "Identity verification is required before you can create PaySplit wallets or external bank beneficiaries."
              : "Your dedicated Paystack salary collection account must be active before you can configure destinations."}
          </p>
          <div className="mt-6">
            <Button variant="primary" size="md" asChild>
              <Link href={href}>{ctaLabel}</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </SurfaceFrame>
  );
}
