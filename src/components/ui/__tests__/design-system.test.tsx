import type { ReactNode } from "react";
import Link from "next/link";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TopNav } from "@/components/layout/top-nav";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PrioritySlider } from "@/components/ui/priority-slider";
import { SegmentedTabs } from "@/components/ui/tabs";
import { WalletCard } from "@/components/ui/wallet-card";

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard",
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

describe("PaySplit Design System primitives", () => {
  it("renders Button variants, loading state, and asChild links", () => {
    const { rerender } = render(<Button variant="primary">Confirm</Button>);
    expect(screen.getByRole("button", { name: "Confirm" })).toBeEnabled();

    rerender(
      <Button variant="destructive" isLoading>
        Delete
      </Button>
    );
    const btn = screen.getByRole("button", { name: "Delete" });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute("aria-busy", "true");

    rerender(
      <Button variant="outline" asChild>
        <Link href="/wallets">View Wallets</Link>
      </Button>
    );
    expect(screen.getByRole("link", { name: "View Wallets" })).toHaveAttribute("href", "/wallets");
  });

  it("renders semantic StatusBadge labels", () => {
    render(
      <div>
        <StatusBadge status="success" />
        <StatusBadge status="partially_completed" />
        <StatusBadge status="failed" />
      </div>
    );
    expect(screen.getByText("Success")).toBeInTheDocument();
    expect(screen.getByText("Partially Completed")).toBeInTheDocument();
    expect(screen.getByText("Failed")).toBeInTheDocument();
  });

  it("renders WalletCard target progress only when targetMinor is configured (FR-10)", () => {
    const { rerender } = render(
      <WalletCard
        id="w-1"
        name="Emergency Buffer"
        category="emergency"
        balanceMinor={75_000_000}
        targetMinor={100_000_000}
        createdAtLabel="Dec 23 2026"
      />
    );
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "75");
    expect(screen.getByText("75%")).toBeInTheDocument();

    rerender(
      <WalletCard
        id="w-2"
        name="General Savings"
        category="savings"
        balanceMinor={22_000_000}
        targetMinor={null}
        createdAtLabel="Dec 23 2026"
      />
    );
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    expect(screen.getByText("No savings target configured")).toBeInTheDocument();
  });

  it("enforces PrioritySlider bounds 1..10 and triggers onChange (FR-15)", () => {
    const onChange = vi.fn();
    render(<PrioritySlider value={3} onChange={onChange} />);

    const slider = screen.getByRole("slider", { name: "Execution priority" });
    expect(slider).toHaveAttribute("min", "1");
    expect(slider).toHaveAttribute("max", "10");

    fireEvent.change(slider, { target: { value: "7" } });
    expect(onChange).toHaveBeenCalledWith(7);
  });

  it("switches SegmentedTabs with proper tab ARIA state", () => {
    const onChange = vi.fn();
    render(
      <SegmentedTabs
        ariaLabel="Filter rules"
        value="all"
        onChange={onChange}
        options={[
          { value: "all", label: "All" },
          { value: "active", label: "Active" },
          { value: "paused", label: "Paused" },
        ]}
      />
    );

    expect(screen.getByRole("tab", { name: "All" })).toHaveAttribute("aria-selected", "true");
    fireEvent.click(screen.getByRole("tab", { name: "Active" }));
    expect(onChange).toHaveBeenCalledWith("active");
  });

  it("renders isolated Customer vs Admin TopNav links", () => {
    const { rerender } = render(<TopNav portal="customer" userName="Paul" />);
    expect(screen.getByRole("link", { name: "Dashboard" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Destinations" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Manage Users" })).not.toBeInTheDocument();

    rerender(<TopNav portal="admin" userName="Marcus" />);
    expect(screen.getByRole("link", { name: "Overview" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Manage Users" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Split Rules" })).not.toBeInTheDocument();
  });
});
