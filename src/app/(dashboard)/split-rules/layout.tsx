import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Split Rules",
  description: "Configure and preview how confirmed salary deposits split across wallets and beneficiaries.",
};

export default function SplitRulesLayout({ children }: { children: ReactNode }) {
  return children;
}
