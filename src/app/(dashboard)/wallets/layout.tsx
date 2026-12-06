import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: {
    default: "Wallets",
    template: "%s | PaySplit",
  },
  description: "Manage your purpose-based PaySplit wallets and target savings goals.",
};

export default function WalletsLayout({ children }: { children: ReactNode }) {
  return children;
}
