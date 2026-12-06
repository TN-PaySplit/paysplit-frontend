import type { Metadata } from "next";
import { AdminOverviewClient } from "@/features/admin/components/admin-overview-client";

export const metadata: Metadata = {
  title: "Admin Overview",
};

export default function AdminOverviewPage() {
  return <AdminOverviewClient />;
}
