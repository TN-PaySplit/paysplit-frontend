import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: {
    default: "Customers",
    template: "%s | PaySplit Admin",
  },
  description: "Review and manage registered PaySplit customers and onboarding verification status.",
};

export default function AdminUsersLayout({ children }: { children: ReactNode }) {
  return children;
}
