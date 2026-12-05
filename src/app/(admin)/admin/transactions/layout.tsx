import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Ledger & Transactions",
  description: "Monitor platform-wide salary pay-ins, ledger entries, and disbursement settlement status.",
};

export default function AdminTransactionsLayout({ children }: { children: ReactNode }) {
  return children;
}
