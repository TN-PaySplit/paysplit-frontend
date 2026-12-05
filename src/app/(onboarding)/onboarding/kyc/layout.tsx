import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Identity Verification",
  description: "Submit your BVN and NIN to verify your identity on PaySplit.",
};

export default function OnboardingKycLayout({ children }: { children: ReactNode }) {
  return children;
}
