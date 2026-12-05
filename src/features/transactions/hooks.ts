"use client";

import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/client";
import { ApiError, parseProblemDetail } from "@/lib/api/problem-detail";
import { queryKeys } from "@/lib/api/query-keys";
import type { components } from "@/lib/api/schema";

export type TransactionItem = components["schemas"]["TransactionItemDto"];
export type TransactionPage = components["schemas"]["TransactionPageResponse"];
export type TransactionReceipt = components["schemas"]["TransactionReceiptResponse"];

export interface TransactionFilters {
  scope?: "ALL" | "SALARY" | "WALLET" | "BENEFICIARY";
  status?: string;
  search?: string;
  from?: string;
  to?: string;
  page?: number;
  size?: number;
}

function isNonRetryableClientError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.status === 401 || error.status === 403 || error.status === 404)
  );
}

function buildTransactionQuery(filters: TransactionFilters): string {
  const params = new URLSearchParams();
  if (filters.scope && filters.scope !== "ALL") {
    params.set("scope", filters.scope);
  }
  if (filters.status && filters.status !== "ALL") {
    params.set("status", filters.status);
  }
  if (filters.search && filters.search.trim()) {
    params.set("search", filters.search.trim());
  }
  if (filters.from) {
    params.set("from", filters.from);
  }
  if (filters.to) {
    params.set("to", filters.to);
  }
  params.set("page", String(filters.page ?? 0));
  params.set("size", String(filters.size ?? 10));
  return params.toString();
}

export function useTransactions(filters: TransactionFilters = {}, enabled = true) {
  const key = {
    scope: filters.scope ?? "ALL",
    status: filters.status ?? "ALL",
    search: filters.search ?? "",
    from: filters.from ?? "",
    to: filters.to ?? "",
    page: filters.page ?? 0,
    size: filters.size ?? 10,
  };
  return useQuery({
    queryKey: queryKeys.transactions.list(key),
    queryFn: () =>
      apiFetch<TransactionPage>(`/v1/transactions?${buildTransactionQuery(filters)}`),
    enabled,
    retry: (failureCount, error) =>
      isNonRetryableClientError(error) ? false : failureCount < 1,
  });
}

export function useTransactionReceipt(transactionId: string | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.transactions.detail(transactionId ?? ""),
    queryFn: () => apiFetch<TransactionReceipt>(`/v1/transactions/${transactionId}`),
    enabled: enabled && Boolean(transactionId),
    retry: (failureCount, error) =>
      isNonRetryableClientError(error) ? false : failureCount < 1,
  });
}

async function triggerBlobDownload(
  proxyPath: string,
  fallbackFilename: string
): Promise<void> {
  const response = await fetch(`/api/proxy${proxyPath}`, {
    method: "GET",
    credentials: "same-origin",
  });
  if (!response.ok) {
    const problem = await parseProblemDetail(response);
    throw new ApiError(problem);
  }
  const blob = await response.blob();
  const disposition = response.headers.get("content-disposition");
  const match = disposition ? /filename="([^"]+)"/.exec(disposition) : null;
  const filename = match?.[1] ?? fallbackFilename;

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function downloadReceiptPdf(transactionId: string, referenceCode?: string) {
  return triggerBlobDownload(
    `/v1/transactions/${transactionId}/receipt.pdf`,
    `paysplit-receipt-${referenceCode ?? transactionId}.pdf`
  );
}

export function downloadStatementCsv(filters: {
  from?: string;
  to?: string;
  scope?: string;
}) {
  const params = new URLSearchParams();
  if (filters.from) {
    params.set("from", filters.from);
  }
  if (filters.to) {
    params.set("to", filters.to);
  }
  if (filters.scope && filters.scope !== "ALL") {
    params.set("scope", filters.scope);
  }
  const qs = params.toString();
  return triggerBlobDownload(
    `/v1/transactions/statement.csv${qs ? `?${qs}` : ""}`,
    "paysplit-statement.csv"
  );
}

export function downloadStatementPdf(filters: {
  from?: string;
  to?: string;
  scope?: string;
}) {
  const params = new URLSearchParams();
  if (filters.from) {
    params.set("from", filters.from);
  }
  if (filters.to) {
    params.set("to", filters.to);
  }
  if (filters.scope && filters.scope !== "ALL") {
    params.set("scope", filters.scope);
  }
  const qs = params.toString();
  return triggerBlobDownload(
    `/v1/transactions/statement.pdf${qs ? `?${qs}` : ""}`,
    "paysplit-statement.pdf"
  );
}
