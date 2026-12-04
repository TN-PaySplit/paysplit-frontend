import { ApiError, parseProblemDetail } from "@/lib/api/problem-detail";

export interface ApiRequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  idempotencyKey?: string;
}

/**
 * Same-origin BFF fetch wrapper. Every backend API call from browser/client code
 * must route through `/api/proxy/...`.
 */
export async function apiFetch<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = normalizedPath.startsWith("/api/")
    ? normalizedPath
    : `/api/proxy${normalizedPath}`;

  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");

  let serializedBody: BodyInit | undefined;
  if (options.body !== undefined) {
    if (options.body instanceof FormData || typeof options.body === "string") {
      serializedBody = options.body;
    } else {
      headers.set("Content-Type", "application/json");
      serializedBody = JSON.stringify(options.body);
    }
  }

  if (options.idempotencyKey) {
    headers.set("Idempotency-Key", options.idempotencyKey);
  }

  const response = await fetch(url, {
    ...options,
    headers,
    body: serializedBody,
    credentials: "same-origin",
  });

  if (!response.ok) {
    const problem = await parseProblemDetail(response);
    throw new ApiError(problem);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
