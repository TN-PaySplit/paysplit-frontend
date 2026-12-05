import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:pointer-events-none disabled:opacity-60",
  {
    variants: {
      variant: {
        primary: "bg-brand-700 text-white hover:bg-brand-800 active:bg-brand-800",
        inactive: "cursor-not-allowed bg-brand-50 text-brand-700",
        outline: "border border-gray-150 bg-white text-gray-850 hover:bg-gray-50",
        brandOutline: "border border-brand-200 bg-white text-brand-700 hover:bg-brand-50",
        darkOutline: "border border-white/25 bg-white/5 text-white hover:bg-white/10",
        textlink: "px-0 text-brand-700 hover:text-brand-800 hover:underline",
        destructive: "bg-danger-text text-white hover:bg-danger-text/90",
        ghost: "text-gray-700 hover:bg-gray-50",
      },
      size: {
        lg: "h-12 rounded-[10px] px-6 text-sm",
        md: "h-10 rounded-[10px] px-4 text-sm",
        sm: "h-9 rounded-lg px-3.5 text-xs",
        icon: "h-10 w-10 rounded-lg",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      asChild = false,
      isLoading = false,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || isLoading || variant === "inactive";

    if (asChild) {
      return (
        <Slot
          ref={ref}
          className={cn(buttonVariants({ variant, size, className }))}
          aria-disabled={isDisabled || undefined}
          {...props}
        >
          {children}
        </Slot>
      );
    }

    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        disabled={isDisabled}
        aria-busy={isLoading || undefined}
        {...props}
      >
        {isLoading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";
