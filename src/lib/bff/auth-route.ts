import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_REFRESH_COOKIE,
  clearAuthCookies,
  CUSTOMER_REFRESH_COOKIE,
  setAuthCookies,
} from "@/lib/bff/cookies";
import { getBackendApiUrl } from "@/lib/env";

interface BackendAuthSession {
  accessToken: string;
  refreshToken: string;
  accessExpiresInSeconds: number;
  refreshExpiresInSeconds: number;
  user: unknown;
}

function backendUnavailableResponse(): NextResponse {
  return NextResponse.json(
    {
      title: "Service Unavailable",
      status: 503,
      detail: "PaySplit API is waking up or unavailable. Please try again shortly.",
      code: "BACKEND_UNAVAILABLE",
    },
    { status: 503, headers: { "Content-Type": "application/problem+json" } }
  );
}

export async function forwardJsonPost(
  request: NextRequest,
  backendPath: string
): Promise<NextResponse> {
  try {
    const body = await request.text();
    const upstream = await fetch(`${getBackendApiUrl()}${backendPath}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(25_000),
    });

    const text = await upstream.text();
    return new NextResponse(text, {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("content-type") ?? "application/json",
      },
    });
  } catch {
    return backendUnavailableResponse();
  }
}

export async function forwardAuthSessionPost(
  request: NextRequest,
  backendPath: string,
  portal: "customer" | "admin"
): Promise<NextResponse> {
  try {
    const body = await request.text();
    const upstream = await fetch(`${getBackendApiUrl()}${backendPath}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(25_000),
    });

    if (!upstream.ok) {
      const errorText = await upstream.text();
      return new NextResponse(errorText, {
        status: upstream.status,
        headers: {
          "Content-Type": upstream.headers.get("content-type") ?? "application/problem+json",
        },
      });
    }

    const session = (await upstream.json()) as BackendAuthSession;
    const response = NextResponse.json({ user: session.user }, { status: 200 });
    setAuthCookies(
      response,
      portal,
      session.accessToken,
      session.refreshToken,
      session.accessExpiresInSeconds,
      session.refreshExpiresInSeconds
    );
    return response;
  } catch {
    return backendUnavailableResponse();
  }
}

export async function forwardLogoutPost(
  backendPath: string,
  portal: "customer" | "admin"
): Promise<NextResponse> {
  const cookieStore = await cookies();
  const refreshCookieName = portal === "admin" ? ADMIN_REFRESH_COOKIE : CUSTOMER_REFRESH_COOKIE;
  const refreshToken = cookieStore.get(refreshCookieName)?.value;

  if (refreshToken) {
    try {
      await fetch(`${getBackendApiUrl()}${backendPath}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      });
    } catch {
      // Clear local HttpOnly cookies even if upstream is momentarily unreachable
    }
  }

  const response = NextResponse.json({ message: "Signed out successfully." }, { status: 200 });
  clearAuthCookies(response, portal);
  return response;
}
