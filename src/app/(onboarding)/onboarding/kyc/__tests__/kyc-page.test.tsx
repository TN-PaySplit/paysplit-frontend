import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import OnboardingKycPage from "@/app/(onboarding)/onboarding/kyc/page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  usePathname: () => "/onboarding/kyc",
}));

vi.mock("@/features/auth/hooks", () => ({
  useCurrentUser: () => ({
    data: { id: "user-1", firstName: "Ada", countryCode: "NG" },
    isLoading: false,
    error: null,
  }),
}));

vi.mock("@/features/onboarding/hooks", () => ({
  useVerifyIdentity: () => ({
    mutateAsync: vi.fn(),
    isPending: false,
  }),
}));

describe("OnboardingKycPage", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("clears entered ID value and switches helper copy when toggling from BVN to NIN", () => {
    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <OnboardingKycPage />
      </QueryClientProvider>
    );

    const input = screen.getByLabelText("11-Digit BVN") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "22660061476" } });
    expect(input.value).toBe("22660061476");
    expect(screen.getByText(/\*565\*0#/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "National ID (NIN)" }));

    const ninInput = screen.getByLabelText("11-Digit NIN") as HTMLInputElement;
    expect(ninInput.value).toBe("");
    expect(screen.getByText(/\*346#/)).toBeInTheDocument();
  });

  it("renders Dojah sandbox notice and applies sandbox NIN/BVN on click", () => {
    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <OnboardingKycPage />
      </QueryClientProvider>
    );

    const notice = screen.getByRole("note", { name: "Sandbox verification notice" });
    expect(notice).toHaveTextContent("Sandbox Mode");
    expect(notice).toHaveTextContent("22222222222");
    expect(notice).toHaveTextContent("70123456789");

    fireEvent.click(screen.getByRole("button", { name: /NIN.*70123456789/i }));
    const ninInput = screen.getByLabelText("11-Digit NIN") as HTMLInputElement;
    expect(ninInput.value).toBe("70123456789");

    fireEvent.click(screen.getByRole("button", { name: /BVN.*22222222222/i }));
    const bvnInput = screen.getByLabelText("11-Digit BVN") as HTMLInputElement;
    expect(bvnInput.value).toBe("22222222222");
  });
});
