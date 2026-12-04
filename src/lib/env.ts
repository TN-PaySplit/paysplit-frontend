/**
 * Server-only environment configuration (never imported in client components).
 */
export function getBackendApiUrl(): string {
  const url = process.env.BACKEND_API_URL ?? "http://localhost:8080";
  return url.replace(/\/+$/, "");
}

/**
 * Public client-safe environment configuration.
 * NEVER place secrets or private keys in NEXT_PUBLIC_* variables.
 */
export function getPublicAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
}
