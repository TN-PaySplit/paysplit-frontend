import { describe, expect, it } from "vitest";
import { adminKycReviewSchema, simulatePayInSchema } from "../schemas";

describe("Admin schemas", () => {
  it("validates simulatePayInSchema bounds and userId UUID", () => {
    const valid = simulatePayInSchema.safeParse({
      userId: "11111111-1111-4111-8111-111111111111",
      amountNaira: "500,000.00",
      senderName: "Talent Nation",
      triggerAutoSplit: true,
      notes: "Monthly payroll simulation",
    });
    expect(valid.success).toBe(true);

    const zeroAmount = simulatePayInSchema.safeParse({
      userId: "11111111-1111-4111-8111-111111111111",
      amountNaira: "0.50",
      triggerAutoSplit: true,
    });
    expect(zeroAmount.success).toBe(false);
  });

  it("requires reason when rejecting KYC", () => {
    const missingReason = adminKycReviewSchema.safeParse({
      decision: "REJECT",
      reason: "no",
    });
    expect(missingReason.success).toBe(false);

    const approved = adminKycReviewSchema.safeParse({
      decision: "APPROVE",
      reason: "",
    });
    expect(approved.success).toBe(true);
  });
});
