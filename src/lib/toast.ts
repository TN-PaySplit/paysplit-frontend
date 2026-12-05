"use client";

import { sileo, type SileoOptions } from "sileo";
import { ApiError } from "@/lib/api/problem-detail";

export interface ToastInput {
  title: string;
  description?: string;
  duration?: number | null;
}

function toSileoOptions(input: string | ToastInput): SileoOptions {
  if (typeof input === "string") {
    return { title: input };
  }
  return {
    title: input.title,
    description: input.description,
    duration: input.duration,
  };
}

export function getErrorMessage(error: unknown, fallback = "Something went wrong."): string {
  if (error instanceof ApiError) {
    return error.message || fallback;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

export const toast = {
  success: (input: string | ToastInput): string => sileo.success(toSileoOptions(input)),
  error: (input: string | ToastInput): string => sileo.error(toSileoOptions(input)),
  info: (input: string | ToastInput): string => sileo.info(toSileoOptions(input)),
  warning: (input: string | ToastInput): string => sileo.warning(toSileoOptions(input)),
};
