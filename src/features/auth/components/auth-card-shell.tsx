"use client";

import { Globe, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { PaySplitLogo } from "@/components/shared/paysplit-logo";
import { LandingHero } from "@/features/marketing/components/landing-hero";
import { cn } from "@/lib/utils";

interface AuthCardShellProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  showHeaderMark?: boolean;
  minimalLayout?: boolean;
  showCloseButton?: boolean;
  size?: "default" | "wide";
  closeHref?: string;
}

export function AuthCardShell({
  title,
  subtitle,
  children,
  footer,
  showHeaderMark = true,
  minimalLayout = false,
  showCloseButton = true,
  size = "default",
  closeHref = "/",
}: AuthCardShellProps) {
  const router = useRouter();

  useEffect(() => {
    if (minimalLayout || !showCloseButton) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        router.push(closeHref);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [closeHref, minimalLayout, router, showCloseButton]);

  if (minimalLayout) {
    return (
      <div className="flex min-h-screen flex-col justify-between bg-white">
        <header className="border-b border-gray-100 bg-white">
          <div className="mx-auto flex h-16 max-w-[1280px] items-center px-4 sm:px-6 lg:px-8">
            <Link
              href="/"
              prefetch={false}
              className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-600"
            >
              <PaySplitLogo variant="light" markTone="brand" />
            </Link>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center px-4 py-12">
          <div className="text-center">
            <h1 className="text-2xl font-semibold tracking-tight text-black">{title}</h1>
            {subtitle ? <p className="mt-1.5 text-sm text-gray-700">{subtitle}</p> : null}
          </div>
          <div className="mt-6">{children}</div>
          {footer ? <div className="mt-5 text-center text-sm text-gray-700">{footer}</div> : null}
        </main>

        <footer className="border-t border-gray-100 bg-white py-5 text-xs text-gray-700">
          <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center gap-4">
              <span className="font-medium text-black">PaySplit 2026</span>
              <Link href="/terms" className="underline underline-offset-2 hover:text-black">
                Terms of Use
              </Link>
              <Link href="/privacy" className="underline underline-offset-2 hover:text-black">
                Privacy Policy
              </Link>
            </div>
            <div className="inline-flex items-center gap-2 text-gray-700">
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="font-medium text-black">English</span>
              <span className="underline underline-offset-2">Nigeria</span>
            </div>
          </div>
        </footer>
      </div>
    );
  }

  return (
    <>
      <LandingHero blurred />

      <div
        className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto p-4 sm:p-6"
        onClick={(e) => {
          if (showCloseButton && e.target === e.currentTarget) {
            router.push(closeHref);
          }
        }}
      >
        <main
          className={cn(
            "relative z-50 my-auto w-full",
            size === "wide" ? "max-w-[680px]" : "max-w-[460px]"
          )}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-modal-title"
            className="relative w-full rounded-[20px] bg-white px-6 py-7 shadow-[0_24px_60px_rgba(0,0,0,0.45)] sm:px-8 sm:py-8"
          >
            {showCloseButton ? (
              <button
                type="button"
                onClick={() => router.push(closeHref)}
                aria-label="Close modal"
                className="absolute top-5 right-5 inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-700 transition-colors hover:bg-gray-50 hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            ) : null}

            <div className="text-center">
              {showHeaderMark ? (
                <div className="mb-4 flex justify-center">
                  <Link
                    href="/"
                    aria-label="PaySplit Home"
                    className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-600"
                  >
                    <PaySplitLogo variant="light" markTone="black" size="lg" showWordmark={false} />
                  </Link>
                </div>
              ) : null}
              <h1
                id="auth-modal-title"
                className="text-[24px] font-semibold tracking-tight text-black"
              >
                {title}
              </h1>
              {subtitle ? <p className="mt-1.5 text-sm text-gray-700">{subtitle}</p> : null}
            </div>

            <div className="mt-6">{children}</div>
            {footer ? <div className="mt-4 text-center text-sm text-gray-700">{footer}</div> : null}
          </div>
        </main>
      </div>
    </>
  );
}
