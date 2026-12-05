import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Pay-In Simulator",
  description: "Simulate confirmed salary pay-in webhooks to test end-to-end split distribution.",
};

export default function AdminPayInLayout({ children }: { children: ReactNode }) {
  return children;
}
