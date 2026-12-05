import { describe, expect, it } from "vitest";
import {
  changePasswordSchema,
  profileSettingsSchema,
} from "@/features/settings/schemas";

describe("settings schemas", () => {
  it("validates profile update schema", () => {
    const valid = profileSettingsSchema.safeParse({
      firstName: "Paul",
      lastName: "Adeyemi",
      phoneNumber: "+2348034567890",
      timezone: "Africa/Lagos",
    });
    expect(valid.success).toBe(true);

    const invalidName = profileSettingsSchema.safeParse({
      firstName: "P",
      lastName: "Adeyemi",
      timezone: "Africa/Lagos",
    });
    expect(invalidName.success).toBe(false);
  });

  it("validates password change confirmation matching", () => {
    const valid = changePasswordSchema.safeParse({
      currentPassword: "OldPassword123",
      newPassword: "NewPassword123",
      confirmPassword: "NewPassword123",
    });
    expect(valid.success).toBe(true);

    const mismatch = changePasswordSchema.safeParse({
      currentPassword: "OldPassword123",
      newPassword: "NewPassword123",
      confirmPassword: "DifferentPassword",
    });
    expect(mismatch.success).toBe(false);
  });
});
