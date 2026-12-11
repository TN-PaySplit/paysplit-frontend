import { NextResponse, type NextRequest } from "next/server";
import {
  ADMIN_REFRESH_COOKIE,
  ADMIN_SESSION_COOKIE,
  CUSTOMER_REFRESH_COOKIE,
  CUSTOMER_SESSION_COOKIE,
} from "@/lib/bff/cookies";

const PUBLIC_ADMIN_PATHS = new Set([
  "/admin/login",
  "/admin/forgot-password",
  "/admin/reset-password",
]);

const CUSTOMER_PROTECTED_PREFIXES = [
  "/dashboard",
  "/wallets",
  "/beneficiaries",
  "/split-rules",
  "/split-history",
  "/transactions",
  "/settings",
  "/onboarding",
];

function isCustomerProtectedPath(pathname: string): boolean {
  return CUSTOMER_PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (PUBLIC_ADMIN_PATHS.has(pathname)) {
      return NextResponse.next();
    }
    const hasAdminCookie = Boolean(
      request.cookies.get(ADMIN_SESSION_COOKIE)?.value ||
        request.cookies.get(ADMIN_REFRESH_COOKIE)?.value
    );
    if (!hasAdminCookie) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("next", `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  const hasCustomerSession = Boolean(
    request.cookies.get(CUSTOMER_SESSION_COOKIE)?.value ||
      request.cookies.get(CUSTOMER_REFRESH_COOKIE)?.value
  );

  // Returning users with a persisted ("remember me") session skip the landing/login pages.
  if ((pathname === "/" || pathname === "/login") && hasCustomerSession) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  if (isCustomerProtectedPath(pathname)) {
    const hasCustomerCookie = Boolean(
      request.cookies.get(CUSTOMER_SESSION_COOKIE)?.value ||
        request.cookies.get(CUSTOMER_REFRESH_COOKIE)?.value
    );
    if (!hasCustomerCookie) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/login",
    "/dashboard/:path*",
    "/wallets/:path*",
    "/beneficiaries/:path*",
    "/split-rules/:path*",
    "/split-history/:path*",
    "/transactions/:path*",
    "/settings/:path*",
    "/onboarding/:path*",
    "/admin/:path*",
  ],
};
