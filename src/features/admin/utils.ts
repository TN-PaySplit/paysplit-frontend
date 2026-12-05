import type { StatusBadgeVariant } from "@/components/ui/badge";

export function mapAdminKycBadge(status?: string | null): {
  variant: StatusBadgeVariant;
  label: string;
} {
  switch ((status ?? "").toUpperCase()) {
    case "APPROVED":
      return { variant: "approved", label: "Verified" };
    case "PENDING_REVIEW":
    case "IN_PROGRESS":
      return { variant: "pending_review", label: "Pending Review" };
    case "ACTION_REQUIRED":
      return { variant: "action_required", label: "Action Required" };
    case "REJECTED":
      return { variant: "rejected", label: "Rejected" };
    default:
      return { variant: "draft", label: "Not Started" };
  }
}

export function mapAdminOperationBadge(status?: string | null): {
  variant: StatusBadgeVariant;
  label: string;
} {
  switch ((status ?? "").toUpperCase()) {
    case "COMPLETED":
    case "PROCESSED":
    case "ALLOCATED":
    case "ACTIVE":
    case "SUCCESS":
      return { variant: "completed", label: status === "ALLOCATED" ? "Allocated" : "Completed" };
    case "PARTIALLY_COMPLETED":
    case "PARTIALLY_ALLOCATED":
      return { variant: "partially_completed", label: "Partially Completed" };
    case "IN_PROGRESS":
      return { variant: "in_progress", label: "In Progress" };
    case "RETRYING":
      return { variant: "retrying", label: "Retrying" };
    case "PENDING":
    case "CONFIRMED":
    case "DEPOSIT_ONLY":
    case "RECEIVED":
      return { variant: "pending", label: status === "CONFIRMED" ? "Confirmed" : "Pending" };
    case "FAILED":
      return { variant: "failed", label: "Failed" };
    case "REVERSED":
      return { variant: "reversed", label: "Reversed" };
    case "NO_ACTIVE_RULES":
      return { variant: "paused", label: "No Active Rules" };
    case "IGNORED":
      return { variant: "skipped", label: "Ignored" };
    default:
      return { variant: "draft", label: status ?? "Unknown" };
  }
}

export function formatAdminDate(iso?: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-NG", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatAdminDateTime(iso?: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-NG", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
