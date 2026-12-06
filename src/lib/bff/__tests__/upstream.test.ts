import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { forwardAuthSessionPost, forwardJsonPost } from "@/lib/bff/auth-route";
import { isTransientGatewayResponse } from "@/lib/bff/upstream";

describe("BFF upstream resilience helpers", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("identifies non-JSON 502/503/504 responses as transient gateway responses", () => {
    expect(isTransientGatewayResponse(503, "text/html; charset=utf-8")).toBe(true);
    expect(isTransientGatewayResponse(502, "text/plain")).toBe(true);
    expect(isTransientGatewayResponse(504, null)).toBe(true);
    expect(isTransientGatewayResponse(503, "application/problem+json")).toBe(false);
    expect(isTransientGatewayResponse(422, "text/html")).toBe(false);
  });

  it("normalizes upstream 503 HTML cold-start responses in forwardJsonPost", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response("<html><body>Your service is almost ready</body></html>", {
        status: 503,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      })
    );

    const request = new NextRequest("https://my-paysplit.vercel.app/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "ada@paysplit.ng" }),
    });

    const response = await forwardJsonPost(request, "/api/v1/auth/register");
    expect(response.status).toBe(503);
    expect(response.headers.get("Content-Type")).toContain("application/problem+json");
    expect(response.headers.get("Retry-After")).toBe("5");

    const body = (await response.json()) as { code: string; detail: string };
    expect(body.code).toBe("BACKEND_WAKEUP");
    expect(body.detail).toBe(
      "The PaySplit server is waking up. Please wait a few seconds and try again."
    );
  });

  it("returns BACKEND_WAKEUP_TIMEOUT when forwardAuthSessionPost times out", async () => {
    const timeoutErr = new Error("The operation timed out.");
    timeoutErr.name = "TimeoutError";
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(timeoutErr);

    const request = new NextRequest("https://my-paysplit.vercel.app/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "ada@paysplit.ng", password: "Password1" }),
    });

    const response = await forwardAuthSessionPost(
      request,
      "/api/v1/auth/login",
      "customer"
    );
    expect(response.status).toBe(503);
    expect(response.headers.get("Content-Type")).toContain("application/problem+json");
    expect(response.headers.get("Retry-After")).toBe("5");

    const body = (await response.json()) as { code: string; detail: string };
    expect(body.code).toBe("BACKEND_WAKEUP_TIMEOUT");
  });
});
