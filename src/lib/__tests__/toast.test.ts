import { describe, expect, it, vi } from "vitest";

const { mockSileo } = vi.hoisted(() => ({
  mockSileo: {
    success: vi.fn(() => "id-success"),
    error: vi.fn(() => "id-error"),
    info: vi.fn(() => "id-info"),
    warning: vi.fn(() => "id-warning"),
  },
}));

vi.mock("sileo", () => ({
  sileo: mockSileo,
}));

import { ApiError } from "@/lib/api/problem-detail";
import { getErrorMessage, toast } from "@/lib/toast";

describe("Sileo toast helper", () => {
  it("forwards string and object payloads to sileo methods", () => {
    expect(toast.success("Saved")).toBe("id-success");
    expect(mockSileo.success).toHaveBeenCalledWith({ title: "Saved" });

    expect(
      toast.error({
        title: "Sign in failed",
        description: "Invalid credentials",
        duration: 5000,
      })
    ).toBe("id-error");
    expect(mockSileo.error).toHaveBeenCalledWith({
      title: "Sign in failed",
      description: "Invalid credentials",
      duration: 5000,
    });

    toast.info("Refreshing ledger");
    expect(mockSileo.info).toHaveBeenCalledWith({ title: "Refreshing ledger" });

    toast.warning({ title: "Low balance", description: "Check split allocation" });
    expect(mockSileo.warning).toHaveBeenCalledWith({
      title: "Low balance",
      description: "Check split allocation",
    });
  });

  it("extracts readable messages from ApiError, Error, and unknown values", () => {
    const apiErr = new ApiError({
      status: 422,
      title: "Unprocessable Entity",
      detail: "BVN Not Found",
      code: "KYC_VERIFICATION_REJECTED",
    });
    expect(getErrorMessage(apiErr, "Fallback")).toBe("BVN Not Found");
    expect(getErrorMessage(new Error("Network timeout"), "Fallback")).toBe("Network timeout");
    expect(getErrorMessage(null, "Fallback message")).toBe("Fallback message");
  });
});
