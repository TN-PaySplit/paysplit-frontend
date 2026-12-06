export interface ProblemDetail {
  type?: string;
  title?: string;
  status: number;
  detail?: string;
  instance?: string;
  code?: string;
  fieldErrors?: Record<string, string>;
  timestamp?: string;
  traceId?: string;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fieldErrors: Record<string, string>;
  readonly traceId?: string;

  constructor(problem: ProblemDetail) {
    super(problem.detail ?? problem.title ?? `Request failed (${problem.status})`);
    this.name = "ApiError";
    this.status = problem.status;
    this.code = problem.code ?? "API_ERROR";
    this.fieldErrors = problem.fieldErrors ?? {};
    this.traceId = problem.traceId;
  }
}

export async function parseProblemDetail(response: Response): Promise<ProblemDetail> {
  const fallback: ProblemDetail = {
    status: response.status,
    title: response.statusText || "Request Error",
    detail: `Request failed with status ${response.status}`,
    code: response.status >= 500 ? "SERVER_ERROR" : "REQUEST_ERROR",
  };

  try {
    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.includes("json")) {
      if (response.status === 502 || response.status === 503 || response.status === 504) {
        return {
          status: response.status,
          title: "Service Temporarily Unavailable",
          detail: "The PaySplit server is waking up. Please wait a few seconds and try again.",
          code: "BACKEND_WAKEUP",
        };
      }
      return fallback;
    }
    const raw: unknown = await response.json();
    if (!raw || typeof raw !== "object") {
      return fallback;
    }
    const obj = raw as Record<string, unknown>;
    const rawFieldErrors = obj.fieldErrors;
    const fieldErrors: Record<string, string> = {};
    if (rawFieldErrors && typeof rawFieldErrors === "object" && !Array.isArray(rawFieldErrors)) {
      for (const [k, v] of Object.entries(rawFieldErrors)) {
        if (typeof v === "string") {
          fieldErrors[k] = v;
        }
      }
    }

    return {
      type: typeof obj.type === "string" ? obj.type : undefined,
      title: typeof obj.title === "string" ? obj.title : fallback.title,
      status: typeof obj.status === "number" ? obj.status : response.status,
      detail: typeof obj.detail === "string" ? obj.detail : fallback.detail,
      instance: typeof obj.instance === "string" ? obj.instance : undefined,
      code: typeof obj.code === "string" ? obj.code : fallback.code,
      fieldErrors,
      timestamp: typeof obj.timestamp === "string" ? obj.timestamp : undefined,
      traceId: typeof obj.traceId === "string" ? obj.traceId : undefined,
    };
  } catch {
    return fallback;
  }
}
