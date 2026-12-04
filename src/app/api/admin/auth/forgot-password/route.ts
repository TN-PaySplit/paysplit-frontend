import { NextRequest } from "next/server";
import { forwardJsonPost } from "@/lib/bff/auth-route";

export async function POST(request: NextRequest) {
  return forwardJsonPost(request, "/api/v1/admin/auth/forgot-password");
}
