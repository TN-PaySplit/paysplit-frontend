import { z } from "zod";
import { parseNairaInputToKobo } from "@/lib/money";

export const WALLET_CATEGORIES = [
  { value: "SAVINGS", label: "Savings", uiKey: "savings" },
  { value: "EMERGENCY", label: "Emergency", uiKey: "emergency" },
  { value: "RENT", label: "Rent", uiKey: "rent" },
  { value: "BILLS", label: "Bills", uiKey: "bills" },
  { value: "EDUCATION", label: "Education", uiKey: "education" },
  { value: "TRAVEL", label: "Travel", uiKey: "travel" },
  { value: "INVESTMENT", label: "Investment", uiKey: "investment" },
  { value: "OTHER", label: "Other", uiKey: "other" },
] as const;

export type BackendWalletCategory = (typeof WALLET_CATEGORIES)[number]["value"];

export const WALLET_ACCENT_SWATCHES = [
  { hex: "#2689D4", label: "PaySplit Blue" },
  { hex: "#64112B", label: "Burgundy" },
  { hex: "#16A34A", label: "Emerald" },
  { hex: "#D97706", label: "Amber" },
  { hex: "#4F46E5", label: "Indigo" },
  { hex: "#0F766E", label: "Teal" },
] as const;

export const BENEFICIARY_CATEGORIES = [
  "Rent",
  "Family Support",
  "Vendor",
  "Savings",
  "Bills",
  "Other",
] as const;

export const walletFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Wallet name must be at least 2 characters")
      .max(80, "Wallet name must be at most 80 characters"),
    category: z.enum([
      "SAVINGS",
      "EMERGENCY",
      "RENT",
      "BILLS",
      "EDUCATION",
      "TRAVEL",
      "INVESTMENT",
      "OTHER",
    ]),
    accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Select a valid accent color"),
    noTarget: z.boolean(),
    targetAmountNaira: z.string().optional(),
  })
  .superRefine((val, ctx) => {
    if (!val.noTarget) {
      const kobo = parseNairaInputToKobo(val.targetAmountNaira ?? "");
      if (kobo === null || kobo <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["targetAmountNaira"],
          message: "Enter a target amount greater than ₦0 or check No Targeted Amount",
        });
      }
    }
  });

export type WalletFormValues = z.infer<typeof walletFormSchema>;

export const moveToSalarySchema = z.object({
  amountNaira: z
    .string()
    .trim()
    .refine((val) => {
      const kobo = parseNairaInputToKobo(val);
      return kobo !== null && kobo > 0;
    }, "Enter an amount greater than ₦0"),
  description: z.string().trim().max(200, "Note must be at most 200 characters").optional(),
});

export type MoveToSalaryFormValues = z.infer<typeof moveToSalarySchema>;

export const createBeneficiarySchema = z.object({
  bankCode: z.string().trim().min(1, "Select a bank"),
  accountNumber: z
    .string()
    .trim()
    .regex(/^\d{10}$/, "Enter a valid 10-digit NUBAN account number"),
  category: z.string().trim().min(1, "Select a category").max(32),
  narration: z.string().trim().max(120, "Narration must be at most 120 characters").optional(),
});

export type CreateBeneficiaryFormValues = z.infer<typeof createBeneficiarySchema>;

export const updateBeneficiarySchema = z.object({
  category: z.string().trim().min(1, "Select a category").max(32),
  narration: z.string().trim().max(120, "Narration must be at most 120 characters").optional(),
  status: z.enum(["ACTIVE", "PAUSED"]),
});

export type UpdateBeneficiaryFormValues = z.infer<typeof updateBeneficiarySchema>;

export function toWalletCardCategory(
  category: BackendWalletCategory
): "savings" | "emergency" | "rent" | "bills" | "education" | "travel" | "investment" | "other" {
  switch (category) {
    case "SAVINGS":
      return "savings";
    case "EMERGENCY":
      return "emergency";
    case "RENT":
      return "rent";
    case "BILLS":
      return "bills";
    case "EDUCATION":
      return "education";
    case "TRAVEL":
      return "travel";
    case "INVESTMENT":
      return "investment";
    default:
      return "other";
  }
}
