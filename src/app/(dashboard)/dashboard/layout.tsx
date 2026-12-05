import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "View your PaySplit balances, upcoming salary schedule, wallets, and recent split executions.",
};

export default function CustomerDashboardLayout({ children }: { children: ReactNode }) {
  return children;
}
