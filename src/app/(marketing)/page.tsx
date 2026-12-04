import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PaySplitLogo } from "@/components/shared/paysplit-logo";
import { Button } from "@/components/ui/button";

export default function MarketingLandingPage() {
  return (
    <div className="bg-paysplit-hero min-h-screen text-white">
      <header className="mx-auto flex h-20 max-w-[1280px] items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-400"
        >
          <PaySplitLogo variant="dark" />
        </Link>

        <nav aria-label="Marketing navigation" className="hidden items-center gap-8 text-sm text-white/85 md:flex">
          <a href="#features" className="hover:text-white">
            About PaySplit
          </a>
          <Link href="/dashboard" className="hover:text-white">
            Customer Portal
          </Link>
          <Link href="/admin" className="hover:text-white">
            Admin Console
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          <Button variant="darkOutline" size="md" asChild>
            <Link href="/login">
              Login <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button variant="primary" size="md" asChild>
            <Link href="/register">
              Get Started <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </header>

      <main
        id="features"
        className="mx-auto flex max-w-[1280px] flex-col justify-center px-4 py-20 sm:px-6 lg:px-8 lg:py-28"
      >
        <div className="max-w-2xl">
          <p className="inline-flex items-center rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-brand-300">
            Design System Foundation Verified
          </p>
          <h1 className="mt-6 text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-[56px] lg:leading-[1.08]">
            We automate salary partitions that ignite financial clarity.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-white/75">
            Receive your salary into a dedicated PaySplit account and automatically distribute it
            into purpose-based Wallets and saved Beneficiaries in priority order.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button variant="primary" size="lg" asChild>
              <Link href="/dashboard">
                Open Customer Portal <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button variant="darkOutline" size="lg" asChild>
              <Link href="/admin/login">Admin Console</Link>
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
