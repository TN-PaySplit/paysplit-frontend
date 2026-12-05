import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Wallet Details",
  description: "Inspect wallet balance, allocation activity, and transfers.",
};

export default function WalletDetailsLayout({ children }: { children: ReactNode }) {
  return children;
}
