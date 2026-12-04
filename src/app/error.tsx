"use client";

import { useEffect } from "react";
import { ErrorBanner } from "@/components/shared/state-primitives";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Unhandled route error:", error.message);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-[60vh] max-w-xl items-center px-4 py-12">
      <ErrorBanner
        title="Unable to load this page"
        message="Something unexpected happened while loading PaySplit. Please try again."
        onRetry={reset}
        className="w-full"
      />
    </main>
  );
}
