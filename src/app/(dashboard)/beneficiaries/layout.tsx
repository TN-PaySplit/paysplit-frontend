import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Beneficiaries",
  description: "Manage saved external bank beneficiaries for automated salary disbursements.",
};

export default function BeneficiariesLayout({ children }: { children: ReactNode }) {
  return children;
}
