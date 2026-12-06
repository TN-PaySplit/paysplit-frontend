import type { Metadata } from "next";
import Link from "next/link";
import { PaySplitLogo } from "@/components/shared/paysplit-logo";

export const metadata: Metadata = {
  title: "Terms of Use",
  description:
    "PaySplit Terms of Use governing customer accounts, KYC verification, salary split rules, and transfers.",
};

export default function TermsOfUsePage() {
  return (
    <div className="flex min-h-screen flex-col justify-between bg-white text-black">
      <header className="border-b border-gray-100 bg-white">
        <div className="mx-auto flex h-16 max-w-[960px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-600"
          >
            <PaySplitLogo variant="light" markTone="brand" />
          </Link>
          <div className="flex items-center gap-4 text-sm font-medium">
            <Link href="/privacy" className="text-gray-700 hover:text-black">
              Privacy Policy
            </Link>
            <Link href="/login" className="text-brand-700 hover:underline">
              Sign in
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[960px] flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <p className="text-xs font-semibold tracking-wider text-brand-700 uppercase">
          Legal &amp; Compliance
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-black">Terms of Use</h1>
        <p className="mt-2 text-sm text-gray-700">Last updated: December 2026</p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-gray-850">
          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-black">1. Service Overview</h2>
            <p>
              PaySplit provides automated salary distribution tools that allow verified customers to
              configure deterministic percentage and fixed split rules across internal Wallets and
              saved external Beneficiaries.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-black">2. Account &amp; KYC Verification</h2>
            <p>
              To provision a dedicated salary receiving account and activate automated payouts, you
              must provide accurate personal details and complete government identity and biometric
              liveness checks through our approved verification partners.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-black">
              3. Automated Salary Split Rules &amp; Transfers
            </h2>
            <p>
              Split allocations run automatically only upon confirmed settlement of incoming salary
              deposits. Expected payday reminders represent schedule estimates and never guarantee
              funds receipt prior to bank settlement. External beneficiary payouts are subject to
              interbank settlement timelines and configured destination validity.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-black">4. Security &amp; Liability</h2>
            <p>
              You are responsible for safeguarding your account password, email verification codes,
              and beneficiary configurations. PaySplit maintains double-entry ledger records for all
              confirmed movements and reserves the right to pause or review suspicious transfers to
              protect account holders.
            </p>
          </section>
        </div>
      </main>

      <footer className="border-t border-gray-100 bg-white py-5 text-xs text-gray-700">
        <div className="mx-auto flex max-w-[960px] flex-wrap items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <span>PaySplit 2026</span>
          <div className="flex items-center gap-4">
            <Link href="/" className="underline underline-offset-2 hover:text-black">
              Home
            </Link>
            <Link href="/privacy" className="underline underline-offset-2 hover:text-black">
              Privacy Policy
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
