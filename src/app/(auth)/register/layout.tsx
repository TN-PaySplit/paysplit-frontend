import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Create Account",
  description: "Create your PaySplit account to automate salary distribution into wallets and beneficiaries.",
};

export default function RegisterLayout({ children }: { children: ReactNode }) {
  return children;
}
