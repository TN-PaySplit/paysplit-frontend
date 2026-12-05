import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Customer Details",
  description: "Inspect customer KYC records, dedicated virtual account, wallets, and split rules.",
};

export default function AdminUserDetailsLayout({ children }: { children: ReactNode }) {
  return children;
}
