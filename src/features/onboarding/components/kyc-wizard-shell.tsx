"use client";

import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { MobileBottomNav, TopNav } from "@/components/layout/top-nav";
import { cn } from "@/lib/utils";

export type KycStepKey = "profile" | "identity" | "liveness";

interface KycWizardShellProps {
  currentStep: KycStepKey;
  userName?: string;
  previousHref?: string;
  skipHref?: string;
  children: ReactNode;
}

const STEPS: ReadonlyArray<{ key: KycStepKey; label: string }> = [
  { key: "profile", label: "Profile Basics" },
  { key: "identity", label: "Identity Verification" },
  { key: "liveness", label: "Biometrics Liveness" },
];

export function KycWizardShell({
  currentStep,
  userName,
  previousHref,
  skipHref = "/dashboard",
  children,
}: KycWizardShellProps) {
  const activeIdx = STEPS.findIndex((step) => step.key === currentStep);

  return (
    <div className="min-h-screen bg-white pb-24 md:pb-12">
      <TopNav portal="customer" userName={userName} />

      <main className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
        <PageHeader
          title="Complete KYC"
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Onboarding" },
          ]}
        />

        <div className="rounded-[24px] border border-gray-100 bg-white p-4 shadow-xs sm:p-5">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[340px_1fr]">
            {/* Left blue-tint vertical stepper card */}
            <aside
              aria-label="Onboarding steps"
              className="flex flex-col items-center justify-between gap-8 rounded-[18px] bg-gradient-to-b from-[#ebf6fe] via-[#f4faff] to-white px-6 py-10 text-center"
            >
              <StackedIdentityIllustration />

              <ol className="flex w-full max-w-[220px] flex-col items-center gap-6">
                {STEPS.map((step, idx) => {
                  const isCompleted = idx < activeIdx;
                  const isActive = idx === activeIdx;
                  return (
                    <li
                      key={step.key}
                      aria-current={isActive ? "step" : undefined}
                      className="flex flex-col items-center gap-1.5"
                    >
                      <span
                        className={cn(
                          "flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold",
                          isCompleted && "bg-black text-white",
                          isActive && "bg-[#33A7F5] text-white",
                          !isCompleted &&
                            !isActive &&
                            "border border-gray-300 bg-white text-gray-500"
                        )}
                      >
                        <Check className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
                      </span>
                      <span
                        className={cn(
                          "text-sm",
                          isActive ? "font-medium text-brand-700" : "text-gray-700"
                        )}
                      >
                        {step.label}
                      </span>
                    </li>
                  );
                })}
              </ol>

              <p className="max-w-[240px] text-xs leading-relaxed text-gray-800">
                We&apos;ll use this number for verification and messages about your account.
              </p>
            </aside>

            {/* Right bordered form container matching Figma */}
            <section className="rounded-[18px] border border-gray-100 bg-[#fbfbfb] p-1.5">
              <div className="flex items-center justify-between px-4 py-3 text-sm">
                {previousHref ? (
                  <Link
                    href={previousHref}
                    className="inline-flex items-center gap-1 font-medium text-gray-800 hover:text-black focus-visible:outline-2 focus-visible:outline-brand-600"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    Previous
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1 text-gray-700">
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    Previous
                  </span>
                )}

                <Link
                  href={skipHref}
                  className="inline-flex items-center gap-1 font-medium text-brand-700 hover:underline focus-visible:outline-2 focus-visible:outline-brand-600"
                >
                  Skip step
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              <div className="rounded-[14px] border border-gray-100 bg-white px-6 py-8 sm:px-12 sm:py-10">
                <div className="mx-auto max-w-[540px]">{children}</div>
              </div>
            </section>
          </div>
        </div>
      </main>

      <MobileBottomNav />
    </div>
  );
}

function StackedIdentityIllustration() {
  return (
    <svg
      width="92"
      height="104"
      viewBox="0 0 92 104"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect x="20" y="6" width="52" height="72" rx="10" fill="#E1E6EB" />
      <rect x="14" y="12" width="64" height="76" rx="10" fill="#EAEEF2" />
      <rect x="8" y="18" width="76" height="80" rx="12" fill="#F8FAFC" stroke="#E2E8F0" />
      <circle cx="46" cy="40" r="8" fill="#64748B" />
      <path d="M35 55C35 50.5817 39.9249 47 46 47C52.0751 47 57 50.5817 57 55" fill="#64748B" />
      <rect x="24" y="64" width="44" height="5" rx="2.5" fill="#94A3B8" />
      <rect x="30" y="74" width="32" height="5" rx="2.5" fill="#CBD5E1" />
    </svg>
  );
}
