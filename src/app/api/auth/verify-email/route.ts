import { NextRequest } from "next/server";
import { forwardAuthSessionPost } from "@/lib/bff/auth-route";

export async function POST(request: NextRequest) {
  return forwardAuthSessionPost(request, "/api/v1/auth/verify-email", "customer");
}
