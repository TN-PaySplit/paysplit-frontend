import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Split History",
  description: "Audit past salary executions and inspect per-destination breakdown records.",
};

export default function SplitHistoryLayout({ children }: { children: ReactNode }) {
  return children;
}
