import type { NextResponse } from "next/server";

export const CUSTOMER_SESSION_COOKIE = "ps_session";
export const ADMIN_SESSION_COOKIE = "ps_admin_session";

export function sessionCookieOptions(maxAgeSeconds = 60 * 60 * 24 * 7) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

export function clearSessionCookie(res: NextResponse, name: string): void {
  res.cookies.set(name, "", {
    ...sessionCookieOptions(0),
    maxAge: 0,
  });
}
