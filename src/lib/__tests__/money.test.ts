import { describe, expect, it } from "vitest";
import { formatKoboToNaira, parseNairaInputToKobo } from "@/lib/money";

describe("money utilities", () => {
  it("formats kobo minor units into Naira strings", () => {
    expect(formatKoboToNaira(0)).toBe("₦0.00");
    expect(formatKoboToNaira(60_000_000)).toBe("₦600,000.00");
    expect(formatKoboToNaira(150_050)).toBe("₦1,500.50");
    expect(formatKoboToNaira(-5_025)).toBe("-₦50.25");
    expect(formatKoboToNaira(10_000_000, { showDecimals: false })).toBe("₦100,000");
  });

  it("parses Naira decimal strings to exact integer kobo without floating-point drift", () => {
    expect(parseNairaInputToKobo("19.99")).toBe(1999);
    expect(parseNairaInputToKobo("600,000.50")).toBe(60_000_050);
    expect(parseNairaInputToKobo("₦5000")).toBe(500_000);
    expect(parseNairaInputToKobo("12.5")).toBe(1250);
    expect(parseNairaInputToKobo("0")).toBe(0);
  });

  it("rejects invalid or over-precision Naira inputs", () => {
    expect(parseNairaInputToKobo("")).toBeNull();
    expect(parseNairaInputToKobo("-100")).toBeNull();
    expect(parseNairaInputToKobo("12.345")).toBeNull();
    expect(parseNairaInputToKobo("abc")).toBeNull();
  });
});
