"use client";

import { useSyncExternalStore } from "react";

const LIGHT_ICON = "/icon-light.svg";
const DARK_ICON = "/icon-dark.svg";
const SSR_FALLBACK_ICON = "/favicon.svg";
const DARK_MODE_QUERY = "(prefers-color-scheme: dark)";

function subscribe(onStoreChange: () => void) {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return () => {};
  }

  const mediaQuery = window.matchMedia(DARK_MODE_QUERY);
  mediaQuery.addEventListener("change", onStoreChange);
  return () => {
    mediaQuery.removeEventListener("change", onStoreChange);
  };
}

function getSnapshot() {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return SSR_FALLBACK_ICON;
  }

  return window.matchMedia(DARK_MODE_QUERY).matches ? DARK_ICON : LIGHT_ICON;
}

function getServerSnapshot() {
  return SSR_FALLBACK_ICON;
}

/**
 * Renders the active theme-specific `<link rel="icon">` via React 19 head
 * hoisting, switching live between `/icon-light.svg` and `/icon-dark.svg`
 * while falling back to `/favicon.svg` during SSR.
 */
export function ThemeFavicon() {
  const iconHref = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  return <link rel="icon" type="image/svg+xml" href={iconHref} />;
}
