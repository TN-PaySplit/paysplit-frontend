import * as React from "react";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export function SurfaceFrame({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-[20px] border border-gray-100 bg-surface-subtle p-4 sm:p-5",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("rounded-2xl border border-gray-100 bg-white text-foreground", className)}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex flex-col gap-1.5 p-5 pb-3", className)} {...props} />;
}

export function CardTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={cn("text-base font-semibold text-black", className)} {...props} />;
}

export function CardDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("text-sm text-gray-700", className)} {...props} />;
}

export function CardContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-5 pt-0", className)} {...props} />;
}

export function CardFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex items-center p-5 pt-0", className)} {...props} />;
}

interface KpiCardProps {
  label: string;
  value: React.ReactNode;
  href?: string;
  hrefLabel?: string;
  footer?: React.ReactNode;
  className?: string;
}

export function KpiCard({
  label,
  value,
  href,
  hrefLabel,
  footer,
  className,
}: KpiCardProps) {
  return (
    <div
      className={cn(
        "bg-kpi-gradient flex flex-col justify-between rounded-2xl border border-brand-100/70 p-5",
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-gray-700">{label}</span>
        {href ? (
          <Link
            href={href}
            aria-label={hrefLabel ?? `View ${label}`}
            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-gray-700 hover:bg-brand-100/60 hover:text-black focus-visible:outline-2 focus-visible:outline-brand-600"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        ) : null}
      </div>

      <div className="tabular-money mt-4 text-2xl font-bold tracking-tight text-black sm:text-[26px]">
        {value}
      </div>

      {footer ? <div className="mt-3 text-xs text-gray-700">{footer}</div> : null}
    </div>
  );
}
