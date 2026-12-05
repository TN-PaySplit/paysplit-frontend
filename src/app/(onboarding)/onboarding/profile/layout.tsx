import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Complete Profile",
  description: "Complete your PaySplit profile details to proceed with account onboarding.",
};

export default function OnboardingProfileLayout({ children }: { children: ReactNode }) {
  return children;
}
