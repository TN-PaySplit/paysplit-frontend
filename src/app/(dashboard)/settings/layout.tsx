import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Settings",
  description: "Update your PaySplit profile, salary schedule, security settings, and dedicated account details.",
};

export default function CustomerSettingsLayout({ children }: { children: ReactNode }) {
  return children;
}
