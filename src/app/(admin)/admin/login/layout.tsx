import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to the PaySplit Admin operations portal.",
};

export default function AdminLoginLayout({ children }: { children: ReactNode }) {
  return children;
}
