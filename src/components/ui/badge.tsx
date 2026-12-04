import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const statusBadgeVariants = cva(
  "inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
  {
    variants: {
      status: {
        success: "bg-success-bg text-success-text",
        completed: "bg-success-bg text-success-text",
        active: "bg-success-bg text-success-text",
        approved: "bg-success-bg text-success-text",
        pending: "bg-warning-bg text-warning-text",
        retrying: "bg-warning-bg text-warning-text",
        in_progress: "bg-brand-50 text-brand-700",
        pending_review: "bg-warning-bg text-warning-text",
        action_required: "bg-warning-bg text-warning-text",
        partially_completed: "bg-warning-bg text-warning-text",
        failed: "bg-danger-bg text-danger-text",
        rejected: "bg-danger-bg text-danger-text",
        unavailable: "bg-danger-bg text-danger-text",
        skipped: "bg-gray-50 text-gray-700",
        paused: "bg-gray-50 text-gray-700",
        draft: "bg-gray-50 text-gray-700",
        reversed: "bg-gray-50 text-gray-800",
      },
    },
    defaultVariants: {
      status: "draft",
    },
  }
);

export type StatusBadgeVariant = NonNullable<VariantProps<typeof statusBadgeVariants>["status"]>;

interface StatusBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  status: StatusBadgeVariant;
  label?: string;
}

const DEFAULT_LABELS: Record<StatusBadgeVariant, string> = {
  success: "Success",
  completed: "Completed",
  active: "Active",
  approved: "Approved",
  pending: "Pending",
  retrying: "Retrying",
  in_progress: "In Progress",
  pending_review: "Pending Review",
  action_required: "Action Required",
  partially_completed: "Partially Completed",
  failed: "Failed",
  rejected: "Rejected",
  unavailable: "Unavailable",
  skipped: "Skipped",
  paused: "Paused",
  draft: "Draft",
  reversed: "Reversed",
};

export function StatusBadge({ status, label, className, ...props }: StatusBadgeProps) {
  return (
    <span className={cn(statusBadgeVariants({ status }), className)} {...props}>
      {label ?? DEFAULT_LABELS[status]}
    </span>
  );
}

export function CategoryBadge({
  children,
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-lg border border-gray-150 bg-white px-2.5 py-0.5 text-xs font-medium text-gray-700 whitespace-nowrap",
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
