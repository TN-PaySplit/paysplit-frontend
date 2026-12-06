"use client";

import { Check, Star } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ErrorBanner, LoadingSkeleton } from "@/components/shared/state-primitives";
import { Button } from "@/components/ui/button";
import { FormFieldError, Input, Label } from "@/components/ui/input";
import { AuthCardShell } from "@/features/auth/components/auth-card-shell";
import { OtpCodeInput } from "@/features/auth/components/otp-code-input";
import { useResendVerification, useVerifyEmail, type UserProfile } from "@/features/auth/hooks";
import { LandingHero } from "@/features/marketing/components/landing-hero";
import { getErrorMessage, toast } from "@/lib/toast";

function WelcomeSunburstRays() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 260 180"
      className="pointer-events-none absolute -top-6 left-1/2 h-44 w-64 -translate-x-1/2 opacity-80"
      fill="none"
    >
      <defs>
        <radialGradient id="welcome-rays-fade" cx="50%" cy="55%" r="52%">
          <stop offset="0%" stopColor="#EBEBEB" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#EBEBEB" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g fill="url(#welcome-rays-fade)">
        <polygon points="130,92 104,0 122,0" />
        <polygon points="130,92 140,0 158,0" />
        <polygon points="130,92 178,4 196,18" />
        <polygon points="130,92 214,34 230,54" />
        <polygon points="130,92 242,74 250,96" />
        <polygon points="130,92 244,116 236,136" />
        <polygon points="130,92 214,154 196,166" />
        <polygon points="130,92 64,18 82,4" />
        <polygon points="130,92 30,54 46,34" />
        <polygon points="130,92 10,96 18,74" />
        <polygon points="130,92 24,136 16,116" />
        <polygon points="130,92 64,166 46,154" />
      </g>
    </svg>
  );
}

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email") ?? "";

  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState("");
  const [localError, setLocalError] = useState<string | undefined>();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [verifiedUser, setVerifiedUser] = useState<UserProfile | null>(null);

  const verifyMutation = useVerifyEmail();
  const resendMutation = useResendVerification();

  useEffect(() => {
    if (cooldown <= 0) {
      return;
    }
    const id = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  if (verifiedUser) {
    return (
      <>
        <LandingHero blurred />

        <div className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto p-4 sm:p-6">
          <main className="relative z-50 my-auto w-full max-w-[680px]">
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="welcome-modal-title"
              className="relative w-full overflow-hidden rounded-[20px] bg-white px-6 py-8 shadow-[0_24px_60px_rgba(0,0,0,0.45)] sm:px-10 sm:py-10"
            >
              <div className="relative pt-2">
                <WelcomeSunburstRays />
                <div className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-b from-[#04111d] via-[#135482] to-[#33A7F5] text-white shadow-md sm:h-24 sm:w-24">
                  <Check className="h-9 w-9 stroke-[3] sm:h-11 sm:w-11" aria-hidden="true" />
                </div>
              </div>

              <div className="mt-6 text-center">
                <h1
                  id="welcome-modal-title"
                  className="text-2xl font-semibold tracking-tight text-black"
                >
                  Welcome to PaySplit, {verifiedUser.firstName ?? "there"}
                </h1>
                <p className="mx-auto mt-2 max-w-md text-sm text-gray-700">
                  Your account and security credentials are confirmed. Let&apos;s personalise your
                  profile and set up your salary partitions in under 3 minutes.
                </p>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-gray-150 bg-white p-4">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-50 px-2.5 py-1 text-xs font-medium text-gray-700">
                    <Star className="h-3 w-3 fill-gray-500 text-gray-500" aria-hidden="true" />
                    Step 1
                  </span>
                  <h2 className="mt-3 text-sm font-semibold text-black">
                    Profile &amp; Identity Verification
                  </h2>
                  <p className="mt-1 text-xs text-gray-700">Biometric liveness</p>
                </div>
                <div className="rounded-2xl border border-gray-150 bg-white p-4">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-50 px-2.5 py-1 text-xs font-medium text-gray-700">
                    <Star className="h-3 w-3 fill-gray-500 text-gray-500" aria-hidden="true" />
                    Step 2
                  </span>
                  <h2 className="mt-3 text-sm font-semibold text-black">Setup Checklist</h2>
                  <p className="mt-1 text-xs text-gray-700">Income, vaults &amp; rules</p>
                </div>
              </div>

              <div className="-mx-6 mt-8 grid grid-cols-1 gap-3 border-t border-gray-100 px-6 pt-6 sm:-mx-10 sm:grid-cols-2 sm:px-10">
                <Button variant="outline" size="lg" asChild>
                  <Link href="/dashboard">Go to Dashboard</Link>
                </Button>
                <Button variant="primary" size="lg" asChild>
                  <Link href="/onboarding/profile">Continue to KYC</Link>
                </Button>
              </div>
            </div>
          </main>
        </div>
      </>
    );
  }

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(undefined);
    setSubmitError(null);
    if (!email.trim()) {
      setLocalError("Please enter the email address you registered with.");
      return;
    }
    if (!/^\d{6}$/.test(code)) {
      setLocalError("Enter the 6-digit verification code.");
      return;
    }
    try {
      const result = await verifyMutation.mutateAsync({ email: email.trim(), code });
      setVerifiedUser(result.user);
    } catch (err) {
      const message = getErrorMessage(err, "Invalid or expired verification code.");
      setSubmitError(message);
      toast.error({
        title: "Verification failed",
        description: message,
      });
    }
  };

  const handleResend = async () => {
    setLocalError(undefined);
    setSubmitError(null);
    if (!email.trim()) {
      setLocalError("Enter your email address first to resend the code.");
      return;
    }
    try {
      const res = await resendMutation.mutateAsync({ email: email.trim() });
      toast.success({
        title: "Verification code sent",
        description: res.message,
      });
      setCooldown(45);
    } catch (err) {
      const message = getErrorMessage(err, "Please try again shortly.");
      setSubmitError(message);
      toast.error({
        title: "Could not resend code",
        description: message,
      });
    }
  };

  return (
    <AuthCardShell
      title="Please check your email"
      subtitle={
        email
          ? `We've sent a code to ${email}`
          : "Enter your email and the 6-digit code sent to your inbox"
      }
    >
      <form onSubmit={handleVerify} noValidate className="space-y-5">
        {submitError ? <ErrorBanner title="Verification failed" message={submitError} /> : null}

        {!initialEmail ? (
          <div>
            <Label htmlFor="verify-email-address">Email</Label>
            <Input
              id="verify-email-address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              className="mt-1.5"
            />
          </div>
        ) : null}

        <div>
          <OtpCodeInput
            value={code}
            onChange={setCode}
            disabled={verifyMutation.isPending}
            hasError={Boolean(localError)}
            describedBy={localError ? "verify-code-error" : undefined}
          />
          <FormFieldError id="verify-code-error" message={localError} className="text-center" />
        </div>

        <p className="text-center text-sm text-gray-700">
          Didn&apos;t get a code?{" "}
          <button
            type="button"
            disabled={cooldown > 0 || resendMutation.isPending}
            onClick={handleResend}
            className="font-medium text-gray-800 underline underline-offset-2 hover:text-black disabled:cursor-not-allowed disabled:opacity-50"
          >
            {cooldown > 0 ? `Resend in ${cooldown}s` : "Click to resend"}
          </button>
          .
        </p>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          isLoading={verifyMutation.isPending}
          className="w-full"
        >
          Verify email
        </Button>
      </form>
    </AuthCardShell>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-md px-4 py-16">
          <LoadingSkeleton rows={4} label="Loading email verification" />
        </main>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
