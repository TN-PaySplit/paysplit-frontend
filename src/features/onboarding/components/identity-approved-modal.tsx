"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

interface IdentityApprovedModalProps {
  open: boolean;
  providerLabel?: string;
  continueHref?: string;
}

export function IdentityApprovedModal({
  open,
  providerLabel = "Your identity and biometric liveness check have been authenticated by the provider.",
  continueHref = "/dashboard?setup=salary",
}: IdentityApprovedModalProps) {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="identity-approved-title"
        className="relative w-full max-w-[420px] overflow-hidden rounded-[20px] bg-white px-6 py-8 shadow-[0_24px_60px_rgba(0,0,0,0.35)] sm:px-8"
      >
        <div className="relative pt-2">
          <svg
            aria-hidden="true"
            viewBox="0 0 260 180"
            className="pointer-events-none absolute -top-6 left-1/2 h-44 w-64 -translate-x-1/2 opacity-80"
            fill="none"
          >
            <defs>
              <radialGradient id="kyc-approved-rays" cx="50%" cy="55%" r="52%">
                <stop offset="0%" stopColor="#EBEBEB" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#EBEBEB" stopOpacity="0" />
              </radialGradient>
            </defs>
            <g fill="url(#kyc-approved-rays)">
              <polygon points="130,92 104,0 122,0" />
              <polygon points="130,92 140,0 158,0" />
              <polygon points="130,92 178,4 196,18" />
              <polygon points="130,92 214,34 230,54" />
              <polygon points="130,92 242,74 250,96" />
              <polygon points="130,92 64,18 82,4" />
              <polygon points="130,92 30,54 46,34" />
              <polygon points="130,92 10,96 18,74" />
            </g>
          </svg>

          <div className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-b from-[#04111d] via-[#135482] to-[#33A7F5] text-white shadow-md">
            <Check className="h-9 w-9 stroke-[3]" aria-hidden="true" />
          </div>
        </div>

        <div className="mt-6 text-center">
          <h2
            id="identity-approved-title"
            className="text-2xl font-semibold tracking-tight text-black"
          >
            Identity Approved
          </h2>
          <p className="mx-auto mt-2 max-w-xs text-sm text-gray-700">{providerLabel}</p>
        </div>

        <div className="-mx-6 mt-7 border-t border-gray-100 px-6 pt-5 sm:-mx-8 sm:px-8">
          <Button variant="primary" size="lg" asChild className="w-full">
            <Link href={continueHref}>Continue to Setup Checklist</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
