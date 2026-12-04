import { cn } from "@/lib/utils";

interface PaySplitLogoProps {
  variant?: "light" | "dark";
  showWordmark?: boolean;
  className?: string;
}

export function PaySplitLogo({
  variant = "light",
  showWordmark = true,
  className,
}: PaySplitLogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <circle cx="14" cy="14" r="14" fill="#33A7F5" />
        <path
          d="M9.5 18.5L18.5 9.5M10 10.5H13.5V14M18 17.5H14.5V14"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showWordmark ? (
        <span
          className={cn(
            "text-base font-semibold tracking-tight",
            variant === "dark" ? "text-white" : "text-black"
          )}
        >
          Paysplit
        </span>
      ) : null}
    </span>
  );
}
