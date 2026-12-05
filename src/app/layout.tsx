import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import type { ReactNode } from "react";
import { QueryProvider } from "@/components/providers/query-provider";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

const appUrl =
  process.env.NEXT_PUBLIC_APP_URL || "https://my-paysplit.vercel.app";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#33a7f5",
};

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  applicationName: "PaySplit",
  title: {
    default: "PaySplit — Automated Salary Distribution",
    template: "%s | PaySplit",
  },
  description:
    "Automatically distribute confirmed salary payments into purpose-based Wallets and saved Beneficiaries with deterministic split rules and transparent settlement tracking.",
  keywords: [
    "PaySplit",
    "salary splitter",
    "automated salary distribution",
    "payroll wallet",
    "personal finance",
    "Nigeria fintech",
    "split rules",
    "beneficiary transfers",
  ],
  authors: [{ name: "PaySplit" }],
  creator: "PaySplit",
  publisher: "PaySplit",
  openGraph: {
    type: "website",
    locale: "en_NG",
    siteName: "PaySplit",
    title: "PaySplit — Automated Salary Distribution",
    description:
      "Automatically distribute confirmed salary payments into purpose-based Wallets and saved Beneficiaries.",
  },
  twitter: {
    card: "summary",
    title: "PaySplit — Automated Salary Distribution",
    description:
      "Automatically distribute confirmed salary payments into purpose-based Wallets and saved Beneficiaries.",
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: [
      {
        url: "/icon-light.svg",
        type: "image/svg+xml",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/icon-dark.svg",
        type: "image/svg+xml",
        media: "(prefers-color-scheme: dark)",
      },
    ],
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-brand-600 focus:px-3.5 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
        >
          Skip to main content
        </a>
        <QueryProvider>
          <div id="main-content">{children}</div>
        </QueryProvider>
      </body>
    </html>
  );
}
