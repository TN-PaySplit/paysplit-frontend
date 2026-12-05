import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: {
    default: "Admin Overview | PaySplit Admin",
    template: "%s | PaySplit Admin",
  },
  description:
    "PaySplit internal operations portal for customer verification, salary pay-in simulation, and ledger monitoring.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-screen bg-background">{children}</div>;
}
