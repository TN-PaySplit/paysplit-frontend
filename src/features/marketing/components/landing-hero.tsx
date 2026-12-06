import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PaySplitLogo } from "@/components/shared/paysplit-logo";
import { Button } from "@/components/ui/button";

interface LandingHeroProps {
  blurred?: boolean;
}

export function LandingHero({ blurred = false }: LandingHeroProps) {
  const HeaderTag = blurred ? "div" : "header";
  const NavTag = blurred ? "div" : "nav";
  const MainTag = blurred ? "div" : "main";

  const content = (
    <div className="relative min-h-screen overflow-hidden bg-[#020508] text-white">
      {/* Ambient radial lighting matching Figma hero frame 6239:53804 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(60% 55% at 15% 75%, rgba(20, 67, 98, 0.38) 0%, rgba(2, 5, 8, 0) 70%), radial-gradient(50% 45% at 72% 45%, rgba(31, 100, 147, 0.24) 0%, rgba(2, 5, 8, 0) 72%)",
        }}
      />

      <HeaderTag className="relative z-20 mx-auto flex h-20 max-w-[1360px] items-center justify-between px-6 lg:px-10">
        {blurred ? (
          <div className="inline-flex items-center">
            <PaySplitLogo variant="dark" markTone="brand" />
          </div>
        ) : (
          <Link
            href="/"
            className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-400"
          >
            <PaySplitLogo variant="dark" markTone="brand" />
          </Link>
        )}

        <NavTag
          {...(blurred ? {} : { "aria-label": "Marketing navigation" })}
          className="hidden items-center gap-8 text-sm font-normal text-white/85 md:flex"
        >
          {blurred ? (
            <>
              <span>About PaySplit</span>
              <span>Privacy</span>
              <span>Terms</span>
            </>
          ) : (
            <>
              <a href="#features" className="transition-colors hover:text-white">
                About PaySplit
              </a>
              <Link href="/privacy" className="transition-colors hover:text-white">
                Privacy
              </Link>
              <Link href="/terms" className="transition-colors hover:text-white">
                Terms
              </Link>
            </>
          )}
        </NavTag>

        <div className="flex items-center gap-6">
          {blurred ? (
            <>
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-white">
                Login <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-brand-700 px-4 text-sm font-medium text-white">
                Get Started <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-white transition-colors hover:text-brand-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
              >
                Login <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Button variant="primary" size="md" asChild>
                <Link href="/register">
                  Get Started <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </>
          )}
        </div>
      </HeaderTag>

      <MainTag
        id={blurred ? undefined : "features"}
        className="relative mx-auto flex min-h-[calc(100vh-5rem)] max-w-[1360px] items-center px-6 pt-6 pb-16 lg:px-10 lg:py-0"
      >
        <div className="relative z-20 max-w-[490px] lg:-mt-10">
          {blurred ? (
            <p className="text-4xl font-normal tracking-[-0.025em] text-white sm:text-5xl lg:text-[58px] lg:leading-[1.08]">
              We automate salary partitions that ignite financial clarity.
            </p>
          ) : (
            <h1 className="text-4xl font-normal tracking-[-0.025em] text-white sm:text-5xl lg:text-[58px] lg:leading-[1.08]">
              We automate salary partitions that ignite financial clarity.
            </h1>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            {blurred ? (
              <>
                <span className="inline-flex items-center gap-3 rounded-xl border border-white/10 bg-[#0d1115]/90 px-4 py-2.5 text-left text-white">
                  <AppleBadgeIcon />
                  <span className="leading-tight">
                    <span className="block text-[10px] text-white/75">Download on the</span>
                    <span className="block text-sm font-semibold">App Store</span>
                  </span>
                </span>
                <span className="inline-flex items-center gap-3 rounded-xl border border-white/10 bg-[#0d1115]/90 px-4 py-2.5 text-left text-white">
                  <PlayBadgeIcon />
                  <span className="leading-tight">
                    <span className="block text-[10px] text-white/75">Download on the</span>
                    <span className="block text-sm font-semibold">Google play</span>
                  </span>
                </span>
              </>
            ) : (
              <>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-3 rounded-xl border border-white/10 bg-[#0d1115]/90 px-4 py-2.5 text-left text-white transition-colors hover:border-white/25 hover:bg-[#131920] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
                >
                  <AppleBadgeIcon />
                  <span className="leading-tight">
                    <span className="block text-[10px] text-white/75">Download on the</span>
                    <span className="block text-sm font-semibold">App Store</span>
                  </span>
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-3 rounded-xl border border-white/10 bg-[#0d1115]/90 px-4 py-2.5 text-left text-white transition-colors hover:border-white/25 hover:bg-[#131920] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
                >
                  <PlayBadgeIcon />
                  <span className="leading-tight">
                    <span className="block text-[10px] text-white/75">Download on the</span>
                    <span className="block text-sm font-semibold">Google play</span>
                  </span>
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Hero laptop showcase positioned to match Figma right/bottom-right composition */}
        <div
          aria-hidden="true"
          className="pointer-events-none mt-10 w-full select-none lg:absolute lg:right-0 lg:bottom-0 lg:mt-0 lg:w-[62%] xl:w-[60%]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/landing-laptop.png"
            alt=""
            loading={blurred ? "lazy" : "eager"}
            decoding="async"
            className="h-auto w-full object-contain object-right-bottom opacity-95"
            style={{
              WebkitMaskImage:
                "linear-gradient(to right, transparent 0%, black 14%, black 95%, transparent 100%)",
              maskImage:
                "linear-gradient(to right, transparent 0%, black 14%, black 95%, transparent 100%)",
            }}
          />
        </div>
      </MainTag>
    </div>
  );

  if (blurred) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      >
        <div className="h-full w-full scale-[1.03] blur-[10px] brightness-[0.65]">
          {content}
        </div>
        <div className="absolute inset-0 bg-[#020810]/45" />
      </div>
    );
  }

  return content;
}

function AppleBadgeIcon() {
  return (
    <svg
      width="20"
      height="24"
      viewBox="0 0 20 24"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M16.52 12.66c-.03-2.96 2.42-4.38 2.53-4.45-1.38-2.02-3.53-2.3-4.29-2.33-1.82-.19-3.57 1.08-4.5 1.08-.94 0-2.38-1.06-3.92-1.03-2 .03-3.85 1.17-4.88 2.96-2.09 3.63-.53 9 1.49 11.94.99 1.44 2.17 3.05 3.72 2.99 1.5-.06 2.06-.97 3.87-.97 1.81 0 2.33.97 3.91.94 1.61-.03 2.63-1.46 3.61-2.91 1.14-1.67 1.61-3.29 1.64-3.37-.04-.02-3.15-1.21-3.18-4.85ZM13.57 4.02c.82-1 1.38-2.39 1.23-3.77-1.19.05-2.64.79-3.49 1.79-.76.88-1.43 2.3-1.25 3.66 1.33.1 2.69-.68 3.51-1.68Z" />
    </svg>
  );
}

function PlayBadgeIcon() {
  return (
    <svg
      width="20"
      height="22"
      viewBox="0 0 20 22"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M1.2 0.8C0.95 1.07 0.8 1.48 0.8 2V20C0.8 20.52 0.95 20.93 1.2 21.2L1.32 21.31L11.4 11.23V11V10.77L1.32 0.69L1.2 0.8Z"
        fill="#FFFFFF"
      />
      <path
        d="M14.76 14.59L11.4 11.23V11V10.77L14.76 7.41L14.91 7.5L18.89 9.76C20.03 10.41 20.03 11.47 18.89 12.12L14.91 14.38L14.76 14.59Z"
        fill="#FFFFFF"
        fillOpacity="0.9"
      />
    </svg>
  );
}
