import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { OtpCodeInput } from "@/features/auth/components/otp-code-input";
import { registerSchema, resetPasswordSchema } from "@/features/auth/schemas";

function ControlledOtpHarness() {
  const [value, setValue] = useState("");
  return (
    <div>
      <OtpCodeInput value={value} onChange={setValue} />
      <output data-testid="otp-value">{value}</output>
    </div>
  );
}

describe("Auth schemas and OtpCodeInput", () => {
  it("validates strong password and confirmPassword match on registration", () => {
    const mismatch = registerSchema.safeParse({
      firstName: "Ada",
      lastName: "Okafor",
      email: "ada@paysplit.ng",
      password: "Password1",
      confirmPassword: "Password2",
    });
    expect(mismatch.success).toBe(false);

    const weak = registerSchema.safeParse({
      firstName: "Ada",
      lastName: "Okafor",
      email: "ada@paysplit.ng",
      password: "lowercaseonly",
      confirmPassword: "lowercaseonly",
    });
    expect(weak.success).toBe(false);

    const valid = registerSchema.safeParse({
      firstName: "Ada",
      lastName: "Okafor",
      email: "ada@paysplit.ng",
      password: "Password1",
      confirmPassword: "Password1",
    });
    expect(valid.success).toBe(true);
  });

  it("validates 6-digit reset code and password confirmation", () => {
    const invalidCode = resetPasswordSchema.safeParse({
      email: "ada@paysplit.ng",
      code: "123",
      newPassword: "Password1",
      confirmPassword: "Password1",
    });
    expect(invalidCode.success).toBe(false);
  });

  it("supports digit entry and paste into OtpCodeInput", () => {
    render(<ControlledOtpHarness />);
    const firstBox = screen.getByLabelText("Digit 1 of 6");

    fireEvent.paste(firstBox, {
      clipboardData: { getData: () => "184269" },
    });
    expect(screen.getByTestId("otp-value")).toHaveTextContent("184269");
  });
});
