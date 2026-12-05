import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Transactions",
  description: "Track confirmed salary inflows, wallet allocations, and external transfers.",
};

export default function TransactionsLayout({ children }: { children: ReactNode }) {
  return children;
}
