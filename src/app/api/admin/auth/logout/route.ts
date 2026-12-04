import { forwardLogoutPost } from "@/lib/bff/auth-route";

export async function POST() {
  return forwardLogoutPost("/api/v1/admin/auth/logout", "admin");
}
