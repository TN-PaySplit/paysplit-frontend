import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Beneficiary Details",
  description: "View beneficiary bank details, split allocations, and payout history.",
};

export default function BeneficiaryDetailsLayout({ children }: { children: ReactNode }) {
  return children;
}
