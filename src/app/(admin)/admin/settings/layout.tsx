import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Admin Settings",
  description: "Manage admin portal access, session settings, and operational configuration.",
};

export default function AdminSettingsLayout({ children }: { children: ReactNode }) {
  return children;
}
