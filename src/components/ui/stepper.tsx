import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface StepItem {
  id: string;
  label: string;
  status: "completed" | "current" | "upcoming";
}

interface OnboardingStepperProps {
  steps: readonly StepItem[];
  footerNote?: string;
  className?: string;
}

export function OnboardingStepper({ steps, footerNote, className }: OnboardingStepperProps) {
  return (
    <aside
      aria-label="Onboarding progress"
      className={cn(
        "flex flex-col justify-between rounded-2xl bg-brand-50 p-6 sm:p-8",
        className
      )}
    >
      <ol className="space-y-6">
        {steps.map((step, index) => {
          const isCompleted = step.status === "completed";
          const isCurrent = step.status === "current";

          return (
            <li
              key={step.id}
              aria-current={isCurrent ? "step" : undefined}
              className="flex flex-col items-center text-center"
            >
              <span
                className={cn(
                  "flex h-6 w-6 items-center justify-center rounded-full border text-xs font-medium",
                  isCompleted
                    ? "border-brand-500 bg-brand-500 text-white"
                    : isCurrent
                      ? "border-brand-500 bg-white text-brand-700"
                      : "border-gray-300 bg-white text-gray-500"
                )}
              >
                {isCompleted ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <span>{index + 1}</span>
                )}
              </span>
              <span
                className={cn(
                  "mt-2 text-sm font-medium",
                  isCurrent || isCompleted ? "text-brand-700" : "text-gray-600"
                )}
              >
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>

      {footerNote ? (
        <p className="mt-8 text-center text-xs leading-relaxed text-gray-700">{footerNote}</p>
      ) : null}
    </aside>
  );
}
