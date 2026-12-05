import { z } from "zod";
import { parseNairaInputToKobo } from "@/lib/money";

export type SplitDestinationType = "WALLET" | "BENEFICIARY";
export type SplitAllocationType = "FIXED" | "PERCENTAGE";
export type SplitRuleStatus = "ACTIVE" | "PAUSED";

/**
 * Parses a decimal percentage string (e.g., "15", "10.5", "33.33") into exact integer basis points
 * (1% = 100 bps, 100% = 10,000 bps) without floating-point drift.
 * Returns null if invalid, <= 0, > 100%, or has > 2 decimal places.
 */
export function parsePercentageToBps(rawInput: string): number | null {
  const cleaned = rawInput.trim().replace(/[%\s]/g, "");
  if (!cleaned) {
    return null;
  }
  const match = /^(\d{1,3})(?:\.(\d{1,2}))?$/.exec(cleaned);
  if (!match) {
    return null;
  }
  const wholePart = match[1];
  if (!wholePart) {
    return null;
  }
  const fracPart = (match[2] ?? "").padEnd(2, "0");
  const bps = Number(wholePart) * 100 + Number(fracPart);
  if (!Number.isSafeInteger(bps) || bps < 1 || bps > 10_000) {
    return null;
  }
  return bps;
}

export function formatBpsToPercent(bps?: number | null): string {
  if (typeof bps !== "number" || !Number.isFinite(bps) || bps <= 0) {
    return "0%";
  }
  const whole = Math.floor(bps / 100);
  const frac = bps % 100;
  if (frac === 0) {
    return `${whole}%`;
  }
  const fracStr = String(frac).padStart(2, "0").replace(/0+$/, "");
  return `${whole}.${fracStr}%`;
}

export function formatBpsToInputString(bps?: number | null): string {
  if (typeof bps !== "number" || !Number.isFinite(bps) || bps <= 0) {
    return "";
  }
  const whole = Math.floor(bps / 100);
  const frac = bps % 100;
  if (frac === 0) {
    return String(whole);
  }
  return `${whole}.${String(frac).padStart(2, "0").replace(/0+$/, "")}`;
}

export const splitRuleFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Rule name must be at least 2 characters")
      .max(100, "Rule name cannot exceed 100 characters"),
    destinationType: z.enum(["WALLET", "BENEFICIARY"]),
    destinationId: z.string().uuid("Select a destination wallet or beneficiary"),
    allocationType: z.enum(["FIXED", "PERCENTAGE"]),
    fixedAmountNaira: z.string().optional(),
    percentageText: z.string().optional(),
    priority: z.number().int().min(1, "Priority must be 1–10").max(10, "Priority must be 1–10"),
    status: z.enum(["ACTIVE", "PAUSED"]),
  })
  .superRefine((values, ctx) => {
    if (values.allocationType === "FIXED") {
      const kobo = parseNairaInputToKobo(values.fixedAmountNaira ?? "");
      if (!kobo || kobo <= 0) {
        ctx.addIssue({
          code: "custom",
          path: ["fixedAmountNaira"],
          message: "Enter a positive Naira amount (up to 2 decimal places)",
        });
      }
    } else {
      const bps = parsePercentageToBps(values.percentageText ?? "");
      if (!bps || bps < 1 || bps > 10_000) {
        ctx.addIssue({
          code: "custom",
          path: ["percentageText"],
          message: "Enter a percentage between 0.01% and 100%",
        });
      }
    }
  });

export type SplitRuleFormValues = z.infer<typeof splitRuleFormSchema>;
