import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Liveness Check",
  description: "Complete your facial liveness check to activate your PaySplit dedicated salary account.",
};

export default function OnboardingLivenessLayout({ children }: { children: ReactNode }) {
  return children;
}
