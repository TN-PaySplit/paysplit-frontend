import { describe, expect, it } from "vitest";
import { ApiError, parseProblemDetail } from "@/lib/api/problem-detail";

describe("parseProblemDetail", () => {
  it("parses RFC 9457 ProblemDetail with fieldErrors", async () => {
    const response = new Response(
      JSON.stringify({
        type: "about:blank",
        title: "Validation Error",
        status: 400,
        detail: "Validation failed",
        code: "VALIDATION_ERROR",
        fieldErrors: { amountMinor: "must be greater than 0" },
        traceId: "trace-123",
      }),
      {
        status: 400,
        headers: { "Content-Type": "application/problem+json" },
      }
    );

    const parsed = await parseProblemDetail(response);
    expect(parsed.status).toBe(400);
    expect(parsed.code).toBe("VALIDATION_ERROR");
    expect(parsed.fieldErrors?.amountMinor).toBe("must be greater than 0");
    expect(parsed.traceId).toBe("trace-123");

    const err = new ApiError(parsed);
    expect(err.message).toBe("Validation failed");
    expect(err.code).toBe("VALIDATION_ERROR");
  });

  it("falls back safely when upstream returns non-JSON error body", async () => {
    const response = new Response("Internal Server Error", {
      status: 500,
      statusText: "Internal Server Error",
      headers: { "Content-Type": "text/plain" },
    });

    const parsed = await parseProblemDetail(response);
    expect(parsed.status).toBe(500);
    expect(parsed.code).toBe("SERVER_ERROR");
    expect(parsed.title).toBe("Internal Server Error");
  });

  it("normalizes transient gateway HTML 503 responses into BACKEND_WAKEUP", async () => {
    const response = new Response("<html><body>Your service is almost ready</body></html>", {
      status: 503,
      statusText: "Service Unavailable",
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });

    const parsed = await parseProblemDetail(response);
    expect(parsed.status).toBe(503);
    expect(parsed.code).toBe("BACKEND_WAKEUP");
    expect(parsed.detail).toBe(
      "The PaySplit server is waking up. Please wait a few seconds and try again."
    );
  });
});
