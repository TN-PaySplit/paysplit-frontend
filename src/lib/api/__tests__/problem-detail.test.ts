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
    const response = new Response("Bad Gateway", {
      status: 502,
      statusText: "Bad Gateway",
      headers: { "Content-Type": "text/plain" },
    });

    const parsed = await parseProblemDetail(response);
    expect(parsed.status).toBe(502);
    expect(parsed.code).toBe("SERVER_ERROR");
    expect(parsed.title).toBe("Bad Gateway");
  });
});
