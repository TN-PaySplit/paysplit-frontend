import { describe, expect, it } from "vitest";
import {
  findCountryOption,
  internationalIdentitySchema,
  nigeriaIdentitySchema,
  normalizePhoneWithDialCode,
  salaryScheduleSchema,
} from "@/features/onboarding/schemas";
import { parseNairaInputToKobo } from "@/lib/money";

describe("Onboarding schemas", () => {
  it("validates 11-digit Nigeria BVN/NIN", () => {
    expect(nigeriaIdentitySchema.safeParse({ idType: "BVN", idValue: "22234918239" }).success).toBe(
      true
    );
    expect(nigeriaIdentitySchema.safeParse({ idType: "NIN", idValue: "1234" }).success).toBe(false);
    expect(
      nigeriaIdentitySchema.safeParse({ idType: "BVN", idValue: "2223491823a" }).success
    ).toBe(false);
  });

  it("validates international document numbers", () => {
    expect(
      internationalIdentitySchema.safeParse({ idType: "PASSPORT", idValue: "A09123456" }).success
    ).toBe(true);
    expect(
      internationalIdentitySchema.safeParse({ idType: "DRIVERS_LICENSE", idValue: "AB1" }).success
    ).toBe(false);
  });

  it("normalizes phone numbers with dial code and strips trunk zero", () => {
    expect(normalizePhoneWithDialCode("+234", "803 456 7890")).toBe("+2348034567890");
    expect(normalizePhoneWithDialCode("+234", "08034567890")).toBe("+2348034567890");
    expect(normalizePhoneWithDialCode("44", "7700 900123")).toBe("+447700900123");
  });

  it("falls back to Nigeria for unknown country codes", () => {
    expect(findCountryOption("gh").currencyCode).toBe("GHS");
    expect(findCountryOption("ZZ").code).toBe("NG");
  });

  it("validates salary schedule day bounds and amount", () => {
    const base = { employerName: "Talent Nation", expectedSalaryNaira: "850000" };
    expect(salaryScheduleSchema.safeParse({ ...base, expectedSalaryDay: 28 }).success).toBe(true);
    expect(salaryScheduleSchema.safeParse({ ...base, expectedSalaryDay: 0 }).success).toBe(false);
    expect(salaryScheduleSchema.safeParse({ ...base, expectedSalaryDay: 32 }).success).toBe(false);
    expect(
      salaryScheduleSchema.safeParse({ ...base, expectedSalaryNaira: "abc", expectedSalaryDay: 1 })
        .success
    ).toBe(false);
  });

  it("converts naira input to exact kobo", () => {
    expect(parseNairaInputToKobo("850,000")).toBe(85_000_000);
    expect(parseNairaInputToKobo("19.99")).toBe(1999);
  });
});
