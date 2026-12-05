import { z } from "zod";
import { parseNairaInputToKobo } from "@/lib/money";

export const simulatePayInSchema = z.object({
  userId: z.string().uuid("Select a customer with an active salary account"),
  amountNaira: z
    .string()
    .trim()
    .min(1, "Enter salary deposit amount in Naira")
    .refine((raw) => {
      const kobo = parseNairaInputToKobo(raw);
      return kobo !== null && kobo >= 100 && kobo <= 50_000_000_00;
    }, "Enter an amount between ₦1.00 and ₦500,000,000.00 (up to 2 decimal places)"),
  senderName: z
    .string()
    .trim()
    .max(200, "Sender name cannot exceed 200 characters")
    .optional(),
  triggerAutoSplit: z.boolean(),
  notes: z.string().trim().max(500, "Notes cannot exceed 500 characters").optional(),
});

export type SimulatePayInFormValues = z.infer<typeof simulatePayInSchema>;

export const adminKycReviewSchema = z
  .object({
    decision: z.enum(["APPROVE", "REJECT"]),
    reason: z.string().trim().max(500, "Reason cannot exceed 500 characters").optional(),
  })
  .superRefine((vals, ctx) => {
    if (vals.decision === "REJECT" && (!vals.reason || vals.reason.trim().length < 5)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["reason"],
        message: "Provide a clear rejection reason (at least 5 characters)",
      });
    }
  });

export type AdminKycReviewFormValues = z.infer<typeof adminKycReviewSchema>;

export const adminStatusToggleSchema = z.object({
  active: z.boolean(),
  reason: z.string().trim().max(300, "Reason cannot exceed 300 characters").optional(),
});

export type AdminStatusToggleFormValues = z.infer<typeof adminStatusToggleSchema>;
