import { NextResponse } from "next/server";

export const BACKEND_TIMEOUT_MS = 45_000;
export const REFRESH_TIMEOUT_MS = 15_000;
export const PROXY_WAKEUP_RETRY_DELAY_MS = 2_500;

export function isTransientGatewayResponse(
  status: number,
  contentType: string | null
): boolean {
  if (status !== 502 && status !== 503 && status !== 504) {
    return false;
  }
  return !(contentType ?? "").toLowerCase().includes("json");
}

export function isTimeoutError(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.name === "TimeoutError" || error.name === "AbortError")
  );
}

export function createBffProblemResponse(
  status: number,
  code: string,
  title: string,
  detail: string,
  extraHeaders?: HeadersInit
): NextResponse {
  const headers = new Headers(extraHeaders);
  headers.set("Content-Type", "application/problem+json");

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
      headers,
    }
  );
}

export function createWakeupProblemResponse(
  code:
    | "BACKEND_WAKEUP"
    | "BACKEND_WAKEUP_TIMEOUT"
    | "BACKEND_UNAVAILABLE" = "BACKEND_WAKEUP"
): NextResponse {
  const detail =
    code === "BACKEND_UNAVAILABLE"
      ? "Unable to reach the PaySplit server right now. Please try again shortly."
      : "The PaySplit server is waking up. Please wait a few seconds and try again.";

  return createBffProblemResponse(
    503,
    code,
    "Service Temporarily Unavailable",
    detail,
    { "Retry-After": "5" }
  );
}
