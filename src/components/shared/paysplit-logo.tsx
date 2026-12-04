import { cn } from "@/lib/utils";

interface PaySplitLogoProps {
  variant?: "light" | "dark";
  markTone?: "brand" | "black";
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<PaySplitLogoProps["size"]>, number> = {
  sm: 24,
  md: 28,
  lg: 36,
};

export function PaySplitLogo({
  variant = "light",
  markTone = "brand",
  size = "md",
  showWordmark = true,
  className,
}: PaySplitLogoProps) {
  const dimension = SIZE_CLASSES[size];
  const fill = markTone === "black" ? "#000000" : "#33A7F5";

  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg
        width={dimension}
        height={dimension}
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <path d="M9 2H19L21.7 4.7L4.7 21.7L2 19V9L9 2Z" fill={fill} />
        <path d="M23.3 6.3L26 9V19L19 26H9L6.3 23.3L23.3 6.3Z" fill={fill} />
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
