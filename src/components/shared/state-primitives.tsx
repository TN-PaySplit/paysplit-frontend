import type { ReactNode } from "react";
import { AlertCircle, Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  action,
  icon,
  className,
}: EmptyStateProps) {
  return (
    <section
      aria-label={title}
      className={cn(
        "flex flex-col items-center justify-center rounded-[20px] border border-dashed border-gray-200 bg-surface-subtle px-6 py-12 text-center",
        className
      )}
    >
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
        {icon ?? <Inbox className="h-5 w-5" aria-hidden="true" />}
      </div>
      <h2 className="text-base font-semibold text-black">{title}</h2>
      <p className="mt-2 max-w-md text-sm text-gray-700">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </section>
  );
}

interface ErrorBannerProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorBanner({
  title = "Something went wrong",
  message,
  onRetry,
  className,
}: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col justify-between gap-3 rounded-2xl border border-danger-accent/25 bg-danger-bg px-4 py-3.5 text-sm sm:flex-row sm:items-center",
        className
      )}
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger-text" aria-hidden="true" />
        <div>
          <p className="font-semibold text-danger-text">{title}</p>
          <p className="text-gray-850">{message}</p>
        </div>
      </div>
      {onRetry ? (
        <Button type="button" variant="outline" size="sm" onClick={onRetry} className="shrink-0">
          Try again
        </Button>
      ) : null}
    </div>
  );
}

interface LoadingSkeletonProps {
  rows?: number;
  label?: string;
  className?: string;
}

export function LoadingSkeleton({
  rows = 3,
  label = "Loading content",
  className,
}: LoadingSkeletonProps) {
  return (
    <div role="status" aria-label={label} className={cn("space-y-3", className)}>
      {Array.from({ length: rows }, (_, idx) => (
        <div key={idx} className="h-12 w-full animate-pulse rounded-xl bg-gray-100" />
      ))}
      <span className="sr-only">{label}</span>
    </div>
  );
}
