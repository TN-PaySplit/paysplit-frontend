import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import CustomerRegisterPage from "@/app/(auth)/register/page";
import { toast } from "@/lib/toast";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn(), back: vi.fn() }),
}));

vi.mock("@/lib/toast", async () => {
  const actual = await vi.importActual<typeof import("@/lib/toast")>("@/lib/toast");
  return {
    ...actual,
    toast: {
      success: vi.fn(),
      error: vi.fn(),
      info: vi.fn(),
      warning: vi.fn(),
    },
  };
});

describe("CustomerRegisterPage", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    pushMock.mockReset();
  });

  it("displays both inline ErrorBanner and error toast on 503 wake-up failure", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          type: "about:blank",
          title: "Service Temporarily Unavailable",
          status: 503,
          detail: "The PaySplit server is waking up. Please wait a few seconds and try again.",
          code: "BACKEND_WAKEUP",
        }),
        {
          status: 503,
          headers: { "Content-Type": "application/problem+json" },
        }
      )
    );

    const queryClient = new QueryClient({
      defaultOptions: { mutations: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <CustomerRegisterPage />
      </QueryClientProvider>
    );

    fireEvent.change(screen.getByLabelText("First Name"), { target: { value: "Ada" } });
    fireEvent.change(screen.getByLabelText("Last Name"), { target: { value: "Okafor" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "ada@paysplit.ng" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "Password1" } });
    fireEvent.change(screen.getByLabelText("Confirm Password"), { target: { value: "Password1" } });

    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Registration failed");
    expect(alert).toHaveTextContent(
      "The PaySplit server is waking up. Please wait a few seconds and try again."
    );

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith({
        title: "Registration failed",
        description:
          "The PaySplit server is waking up. Please wait a few seconds and try again.",
      });
    });
    expect(pushMock).not.toHaveBeenCalled();
  });
});
