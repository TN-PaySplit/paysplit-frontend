import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_REFRESH_COOKIE,
  ADMIN_SESSION_COOKIE,
  clearAuthCookies,
  CUSTOMER_REFRESH_COOKIE,
  CUSTOMER_SESSION_COOKIE,
  setAuthCookies,
} from "@/lib/bff/cookies";
import { getBackendApiUrl } from "@/lib/env";

const ALLOWED_METHODS = new Set(["GET", "POST", "PUT", "PATCH", "DELETE"]);
const PROXY_TIMEOUT_MS = 25_000;

interface RefreshedSession {
  accessToken: string;
  refreshToken: string;
  accessExpiresInSeconds: number;
  refreshExpiresInSeconds: number;
}

function problemResponse(status: number, code: string, title: string, detail: string) {
  return NextResponse.json(
    {
      type: "about:blank",
      title,
      status,
      detail,
      code,
      timestamp: new Date().toISOString(),
    },
    {
      status,
      headers: { "Content-Type": "application/problem+json" },
    }
  );
}

async function tryRefreshSession(
  portal: "customer" | "admin",
  refreshToken: string
): Promise<RefreshedSession | null> {
  const refreshPath =
    portal === "admin" ? "/api/v1/admin/auth/refresh" : "/api/v1/auth/refresh";
  try {
    const res = await fetch(`${getBackendApiUrl()}${refreshPath}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ refreshToken }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      return null;
    }
    return (await res.json()) as RefreshedSession;
  } catch {
    return null;
  }
}

function buildResponseHeaders(upstream: Response): Headers {
  const responseHeaders = new Headers();
  const upstreamType = upstream.headers.get("content-type");
  if (upstreamType) {
    responseHeaders.set("Content-Type", upstreamType);
  }
  const disposition = upstream.headers.get("content-disposition");
  if (disposition) {
    responseHeaders.set("Content-Disposition", disposition);
  }
  return responseHeaders;
}

async function handleProxy(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  if (!ALLOWED_METHODS.has(request.method)) {
    return problemResponse(405, "METHOD_NOT_ALLOWED", "Method Not Allowed", "Unsupported HTTP method");
  }

  const { path } = await context.params;
  if (!path || path.length === 0) {
    return problemResponse(400, "INVALID_PROXY_PATH", "Bad Request", "Missing API path");
  }

  for (const segment of path) {
    if (!segment || segment === "." || segment === ".." || segment.includes("\\")) {
      return problemResponse(400, "INVALID_PROXY_PATH", "Bad Request", "Invalid API path segment");
    }
  }

  const joinedPath = path.join("/");
  if (!joinedPath.startsWith("v1/")) {
    return problemResponse(
      403,
      "FORBIDDEN_PROXY_TARGET",
      "Forbidden",
      "Proxy only forwards versioned /api/v1/* routes"
    );
  }

  const cookieStore = await cookies();
  const isAdminRoute = joinedPath === "v1/admin" || joinedPath.startsWith("v1/admin/");
  const portal: "customer" | "admin" = isAdminRoute ? "admin" : "customer";
  const accessToken = cookieStore.get(
    isAdminRoute ? ADMIN_SESSION_COOKIE : CUSTOMER_SESSION_COOKIE
  )?.value;
  const refreshToken = cookieStore.get(
    isAdminRoute ? ADMIN_REFRESH_COOKIE : CUSTOMER_REFRESH_COOKIE
  )?.value;

  const headers = new Headers();
  const contentType = request.headers.get("content-type");
  if (contentType) {
    headers.set("Content-Type", contentType);
  }
  const accept = request.headers.get("accept");
  if (accept) {
    headers.set("Accept", accept);
  }
  const idempotencyKey = request.headers.get("idempotency-key");
  if (idempotencyKey) {
    headers.set("Idempotency-Key", idempotencyKey);
  }
  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  const targetUrl = `${getBackendApiUrl()}/api/${joinedPath}${request.nextUrl.search}`;
  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  const body = hasBody ? await request.arrayBuffer() : undefined;

  try {
    let upstream = await fetch(targetUrl, {
      method: request.method,
      headers,
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(PROXY_TIMEOUT_MS),
    });

    let refreshed: RefreshedSession | null = null;
    if (upstream.status === 401 && refreshToken) {
      refreshed = await tryRefreshSession(portal, refreshToken);
      if (refreshed) {
        headers.set("Authorization", `Bearer ${refreshed.accessToken}`);
        upstream = await fetch(targetUrl, {
          method: request.method,
          headers,
          body,
          cache: "no-store",
          signal: AbortSignal.timeout(PROXY_TIMEOUT_MS),
        });
      }
    }

    const isNullBodyStatus =
      upstream.status === 204 || upstream.status === 205 || upstream.status === 304;
    const payload = isNullBodyStatus ? null : await upstream.arrayBuffer();
    const response = new NextResponse(payload, {
      status: upstream.status,
      headers: buildResponseHeaders(upstream),
    });

    if (refreshed) {
      setAuthCookies(
        response,
        portal,
        refreshed.accessToken,
        refreshed.refreshToken,
        refreshed.accessExpiresInSeconds,
        refreshed.refreshExpiresInSeconds
      );
    } else if (upstream.status === 401 && (accessToken || refreshToken)) {
      clearAuthCookies(response, portal);
    }

    return response;
  } catch (error) {
    const isTimeout =
      error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
    return problemResponse(
      503,
      isTimeout ? "BACKEND_WAKEUP_TIMEOUT" : "BACKEND_UNAVAILABLE",
      "Service Temporarily Unavailable",
      isTimeout
        ? "The PaySplit API is waking up. Please wait a moment and try again."
        : "Unable to reach the PaySplit API right now. Please try again shortly."
    );
  }
}

export const GET = handleProxy;
export const POST = handleProxy;
export const PUT = handleProxy;
export const PATCH = handleProxy;
export const DELETE = handleProxy;
