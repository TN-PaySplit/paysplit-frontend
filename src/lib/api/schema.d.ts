/**
 * Initial contract placeholder aligned with paysplit-backend Phase 4 bootstrap.
 * Regenerate from the live backend OpenAPI 3.1 spec via `pnpm api:types`.
 */
export interface paths {
  "/api/v1/system/health": {
    get: {
      responses: {
        200: {
          content: {
            "application/json": components["schemas"]["SystemHealthResponse"];
          };
        };
      };
    };
  };
}

export interface components {
  schemas: {
    SystemHealthResponse: {
      status: string;
      service: string;
      timestamp: string;
    };
    ProblemDetail: {
      type?: string;
      title?: string;
      status: number;
      detail?: string;
      code?: string;
      fieldErrors?: Record<string, string>;
      timestamp?: string;
      traceId?: string;
    };
  };
}
