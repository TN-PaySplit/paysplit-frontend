import { describe, expect, it } from "vitest";
import {
  createBeneficiarySchema,
  moveToSalarySchema,
  toWalletCardCategory,
  updateBeneficiarySchema,
  walletFormSchema,
} from "../schemas";

describe("destinations schemas", () => {
  it("validates wallet creation with or without a target amount", () => {
    const withTarget = walletFormSchema.safeParse({
      name: "Emergency Fund",
      category: "EMERGENCY",
      accentColor: "#2689D4",
      noTarget: false,
      targetAmountNaira: "150000",
    });
    expect(withTarget.success).toBe(true);

    const noTarget = walletFormSchema.safeParse({
      name: "Flex Spend",
      category: "OTHER",
      accentColor: "#16A34A",
      noTarget: true,
      targetAmountNaira: "",
    });
    expect(noTarget.success).toBe(true);

    const missingTargetWhenCheckedFalse = walletFormSchema.safeParse({
      name: "Emergency Fund",
      category: "EMERGENCY",
      accentColor: "#2689D4",
      noTarget: false,
      targetAmountNaira: "0",
    });
    expect(missingTargetWhenCheckedFalse.success).toBe(false);
  });

  it("validates positive naira move-to-salary amounts", () => {
    expect(moveToSalarySchema.safeParse({ amountNaira: "2500.50" }).success).toBe(true);
    expect(moveToSalarySchema.safeParse({ amountNaira: "0" }).success).toBe(false);
    expect(moveToSalarySchema.safeParse({ amountNaira: "-100" }).success).toBe(false);
  });

  it("requires valid 10-digit NUBAN for beneficiary creation and allows pause/activate updates", () => {
    expect(
      createBeneficiarySchema.safeParse({
        bankCode: "058",
        accountNumber: "0123456789",
        category: "Rent",
        narration: "House rent",
      }).success
    ).toBe(true);

    expect(
      createBeneficiarySchema.safeParse({
        bankCode: "058",
        accountNumber: "12345",
        category: "Rent",
      }).success
    ).toBe(false);

    expect(
      updateBeneficiarySchema.safeParse({
        category: "Family Support",
        narration: "Monthly",
        status: "PAUSED",
      }).success
    ).toBe(true);
  });

  it("maps backend wallet categories to UI card themes", () => {
    expect(toWalletCardCategory("EMERGENCY")).toBe("emergency");
    expect(toWalletCardCategory("RENT")).toBe("rent");
    expect(toWalletCardCategory("INVESTMENT")).toBe("investment");
  });
});
