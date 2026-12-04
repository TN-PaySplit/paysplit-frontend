import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function Table({ className, ...props }: React.TableHTMLAttributes<HTMLTableElement>) {
  return (
    <div className="w-full overflow-x-auto rounded-2xl border border-gray-100 bg-white">
      <table className={cn("w-full caption-bottom text-sm", className)} {...props} />
    </div>
  );
}

export function TableHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <thead
      className={cn("border-b border-gray-100 bg-surface-subtle [&_tr]:border-b-0", className)}
      {...props}
    />
  );
}

export function TableBody({
  className,
  ...props
}: React.HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <tbody className={cn("divide-y divide-gray-100 [&_tr:last-child]:border-0", className)} {...props} />
  );
}

export function TableRow({ className, ...props }: React.HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr
      className={cn("transition-colors hover:bg-surface-subtle/70", className)}
      {...props}
    />
  );
}

export function TableHead({ className, ...props }: React.ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      className={cn(
        "h-11 px-4 text-left align-middle text-xs font-medium text-gray-700 whitespace-nowrap",
        className
      )}
      {...props}
    />
  );
}

export function TableCell({ className, ...props }: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td className={cn("px-4 py-3.5 align-middle text-sm text-gray-850", className)} {...props} />
  );
}

interface PaginationProps {
  page: number;
  totalPages: number;
  showingCount: number;
  totalCount: number;
  entityLabel?: string;
  onPageChange: (page: number) => void;
}

export function Pagination({
  page,
  totalPages,
  showingCount,
  totalCount,
  entityLabel = "activity entries",
  onPageChange,
}: PaginationProps) {
  const safeTotalPages = Math.max(1, totalPages);
  const pages = Array.from({ length: Math.min(safeTotalPages, 5) }, (_, idx) => idx + 1);

  return (
    <div className="mt-4 flex flex-col items-center justify-between gap-3 text-xs text-gray-700 sm:flex-row">
      <p>
        Showing {showingCount} of {totalCount.toLocaleString("en-NG")} {entityLabel}
      </p>
      <nav aria-label="Pagination" className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          aria-label="Previous page"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-gray-700 hover:bg-gray-50 disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-brand-600"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>

        {pages.map((p) => {
          const active = p === page;
          return (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-brand-600",
                active ? "bg-black text-white" : "text-gray-700 hover:bg-gray-50"
              )}
            >
              {p}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => onPageChange(Math.min(safeTotalPages, page + 1))}
          disabled={page >= safeTotalPages}
          aria-label="Next page"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-gray-700 hover:bg-gray-50 disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-brand-600"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </nav>
    </div>
  );
}

interface ResponsiveDataViewProps {
  desktopTable: React.ReactNode;
  mobileCards: React.ReactNode;
}

export function ResponsiveDataView({ desktopTable, mobileCards }: ResponsiveDataViewProps) {
  return (
    <>
      <div className="hidden md:block">{desktopTable}</div>
      <div className="space-y-3 md:hidden">{mobileCards}</div>
    </>
  );
}
