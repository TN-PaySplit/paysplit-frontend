"use client";

import { Toaster } from "sileo";
import "sileo/styles.css";

export function ToastProvider() {
  return (
    <Toaster
      position="top-right"
      theme="light"
      options={{
        fill: "#0F172A",
        styles: {
          description: "!text-white/90",
        },
      }}
    />
  );
}
