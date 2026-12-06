import type { Metadata } from "next";
import Link from "next/link";
import { PaySplitLogo } from "@/components/shared/paysplit-logo";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "PaySplit Privacy Policy explaining how account, KYC verification, and financial ledger data are protected.",
};

export default function PrivacyPolicyPage() {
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
            <Link href="/terms" className="text-gray-700 hover:text-black">
              Terms of Use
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
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-black">Privacy Policy</h1>
        <p className="mt-2 text-sm text-gray-700">Last updated: December 2026</p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-gray-850">
          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-black">1. Information Collected</h2>
            <p>
              We collect account registration details (name, email address, phone number, and
              country/timezone preferences), salary schedule settings, Wallet and Beneficiary
              instructions, and audit/session metadata required to operate PaySplit securely.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-black">
              2. KYC &amp; Financial Data Protection
            </h2>
            <p>
              Government identity numbers (such as BVN or NIN) and biometric liveness captures are
              transmitted over TLS for verification, hashed/masked before audit storage, and never
              logged in plaintext. Session tokens are stored strictly in encrypted, HTTP-only cookies.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-black">3. Third-Party Processors</h2>
            <p>
              PaySplit integrates with regulated payment, identity verification, and transactional
              email providers solely to verify customer identity, provision virtual salary accounts,
              execute requested payouts, and deliver account security notifications.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-black">4. Retention &amp; User Rights</h2>
            <p>
              Immutable financial ledger and compliance audit records are retained as required by
              applicable financial regulations. You may review and update your profile, salary
              preferences, Wallets, and Beneficiaries directly inside your Settings dashboard.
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
            <Link href="/terms" className="underline underline-offset-2 hover:text-black">
              Terms of Use
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
