import type { NextResponse } from "next/server";

export const CUSTOMER_SESSION_COOKIE = "ps_session";
export const CUSTOMER_REFRESH_COOKIE = "ps_refresh";
export const ADMIN_SESSION_COOKIE = "ps_admin_session";
export const ADMIN_REFRESH_COOKIE = "ps_admin_refresh";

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

export function setAuthCookies(
  res: NextResponse,
  portal: "customer" | "admin",
  accessToken: string,
  refreshToken: string,
  accessMaxAgeSeconds: number,
  refreshMaxAgeSeconds: number
): void {
  const accessName = portal === "admin" ? ADMIN_SESSION_COOKIE : CUSTOMER_SESSION_COOKIE;
  const refreshName = portal === "admin" ? ADMIN_REFRESH_COOKIE : CUSTOMER_REFRESH_COOKIE;
  res.cookies.set(accessName, accessToken, sessionCookieOptions(accessMaxAgeSeconds));
  res.cookies.set(refreshName, refreshToken, sessionCookieOptions(refreshMaxAgeSeconds));
}

export function clearAuthCookies(res: NextResponse, portal: "customer" | "admin"): void {
  if (portal === "admin") {
    clearSessionCookie(res, ADMIN_SESSION_COOKIE);
    clearSessionCookie(res, ADMIN_REFRESH_COOKIE);
  } else {
    clearSessionCookie(res, CUSTOMER_SESSION_COOKIE);
    clearSessionCookie(res, CUSTOMER_REFRESH_COOKIE);
  }
}
