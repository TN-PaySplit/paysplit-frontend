import { describe, expect, it } from "vitest";
import {
  formatBpsToInputString,
  formatBpsToPercent,
  parsePercentageToBps,
  splitRuleFormSchema,
} from "@/features/splits/schemas";

describe("splits schemas and basis points helpers", () => {
  it("parses percentage strings to exact integer basis points without float drift", () => {
    expect(parsePercentageToBps("15")).toBe(1500);
    expect(parsePercentageToBps("10.5")).toBe(1050);
    expect(parsePercentageToBps("33.33%")).toBe(3333);
    expect(parsePercentageToBps("0.01")).toBe(1);
    expect(parsePercentageToBps("100")).toBe(10000);
    expect(parsePercentageToBps("0")).toBeNull();
    expect(parsePercentageToBps("100.01")).toBeNull();
    expect(parsePercentageToBps("12.345")).toBeNull();
  });

  it("formats basis points cleanly for display and input editing", () => {
    expect(formatBpsToPercent(1500)).toBe("15%");
    expect(formatBpsToPercent(1050)).toBe("10.5%");
    expect(formatBpsToPercent(3333)).toBe("33.33%");
    expect(formatBpsToInputString(1050)).toBe("10.5");
    expect(formatBpsToInputString(2000)).toBe("20");
  });

  it("validates split rule form schema for both fixed and percentage allocations", () => {
    const validPercentage = splitRuleFormSchema.safeParse({
      name: "Emergency Fund",
      destinationType: "WALLET",
      destinationId: "11111111-1111-4111-8111-111111111111",
      allocationType: "PERCENTAGE",
      percentageText: "15.5",
      priority: 1,
      status: "ACTIVE",
    });
    expect(validPercentage.success).toBe(true);

    const validFixed = splitRuleFormSchema.safeParse({
      name: "Mom Allowance",
      destinationType: "BENEFICIARY",
      destinationId: "22222222-2222-4222-8222-222222222222",
      allocationType: "FIXED",
      fixedAmountNaira: "50,000",
      priority: 2,
      status: "ACTIVE",
    });
    expect(validFixed.success).toBe(true);

    const invalidPriority = splitRuleFormSchema.safeParse({
      name: "Bad Priority",
      destinationType: "WALLET",
      destinationId: "11111111-1111-4111-8111-111111111111",
      allocationType: "FIXED",
      fixedAmountNaira: "1000",
      priority: 11,
      status: "ACTIVE",
    });
    expect(invalidPriority.success).toBe(false);

    const invalidPercent = splitRuleFormSchema.safeParse({
      name: "Over 100",
      destinationType: "WALLET",
      destinationId: "11111111-1111-4111-8111-111111111111",
      allocationType: "PERCENTAGE",
      percentageText: "105",
      priority: 1,
      status: "ACTIVE",
    });
    expect(invalidPercent.success).toBe(false);
  });
});
