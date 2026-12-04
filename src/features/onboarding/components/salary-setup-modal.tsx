"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Briefcase, Landmark, SlidersHorizontal, Users, X } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { ErrorBanner } from "@/components/shared/state-primitives";
import { Button } from "@/components/ui/button";
import { FormFieldError, Input, Label } from "@/components/ui/input";
import { useUpdateSalarySchedule } from "@/features/onboarding/hooks";
import { salaryScheduleSchema, type SalaryScheduleFormValues } from "@/features/onboarding/schemas";
import { ApiError } from "@/lib/api/problem-detail";
import { parseNairaInputToKobo } from "@/lib/money";
import { cn } from "@/lib/utils";

interface SalarySetupModalProps {
  open: boolean;
  onClose: () => void;
  defaultEmployer?: string | null;
  defaultSalaryMinor?: number | null;
  defaultSalaryDay?: number | null;
}

const SETUP_STEPS = [
  { label: "Income", sub: "Salary Info", icon: Briefcase, active: true },
  { label: "Wallets", sub: "Savings Vault", icon: Landmark, active: false },
  { label: "Recipients", sub: "Beneficiary", icon: Users, active: false },
  { label: "Rules", sub: "Split Strategy", icon: SlidersHorizontal, active: false },
] as const;

export function SalarySetupModal({
  open,
  onClose,
  defaultEmployer,
  defaultSalaryMinor,
  defaultSalaryDay,
}: SalarySetupModalProps) {
  const updateSchedule = useUpdateSalarySchedule();

  const initialNaira =
    typeof defaultSalaryMinor === "number" && defaultSalaryMinor > 0
      ? String(Math.round(defaultSalaryMinor / 100))
      : "";

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SalaryScheduleFormValues>({
    resolver: zodResolver(salaryScheduleSchema),
    defaultValues: {
      employerName: defaultEmployer ?? "",
      expectedSalaryNaira: initialNaira,
      expectedSalaryDay: defaultSalaryDay ?? 28,
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        employerName: defaultEmployer ?? "",
        expectedSalaryNaira: initialNaira,
        expectedSalaryDay: defaultSalaryDay ?? 28,
      });
    }
  }, [defaultEmployer, defaultSalaryDay, initialNaira, open, reset]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, open]);

  if (!open) {
    return null;
  }

  const onSubmit = async (values: SalaryScheduleFormValues) => {
    const kobo = parseNairaInputToKobo(values.expectedSalaryNaira);
    if (kobo === null) {
      return;
    }
    try {
      await updateSchedule.mutateAsync({
        employerName: values.employerName.trim(),
        expectedSalaryMinor: kobo,
        expectedSalaryDay: values.expectedSalaryDay,
      });
      onClose();
    } catch {
      // Error surfaced via updateSchedule.error
    }
  };

  const apiError = updateSchedule.error instanceof ApiError ? updateSchedule.error : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="salary-setup-title"
        className="relative my-auto w-full max-w-[540px] rounded-[20px] bg-white p-6 shadow-[0_24px_60px_rgba(0,0,0,0.35)] sm:p-8"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close salary setup dialog"
          className="absolute top-5 right-5 inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-700 transition-colors hover:bg-gray-50 hover:text-black focus-visible:outline-2 focus-visible:outline-brand-600"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="text-center">
          <h2 id="salary-setup-title" className="text-xl font-semibold tracking-tight text-black">
            Configure your Salary Partitions
          </h2>
          <p className="mt-1 text-xs text-gray-700">
            Configure your expected salary details to unlock goal previews and reminders.
          </p>
        </div>

        {/* 4-step Setup Checklist progress bar */}
        <div
          aria-hidden="true"
          className="mt-5 grid grid-cols-4 gap-2 border-b border-gray-100 pb-4 text-center"
        >
          {SETUP_STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div key={step.label} className="flex flex-col items-center gap-1">
                <span
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-full border",
                    step.active
                      ? "border-brand-700 bg-brand-700 text-white"
                      : "border-gray-200 bg-surface-muted text-gray-600"
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span
                  className={cn(
                    "text-xs font-semibold",
                    step.active ? "text-black" : "text-gray-700"
                  )}
                >
                  {step.label}
                </span>
                <span className="text-[11px] text-gray-700">{step.sub}</span>
              </div>
            );
          })}
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-5 space-y-4">
          {apiError ? <ErrorBanner title="Could not save salary schedule" message={apiError.message} /> : null}

          <h3 className="text-sm font-semibold text-black">Salary Income Source</h3>

          <div>
            <Label htmlFor="salary-employer">Employer</Label>
            <Input
              id="salary-employer"
              placeholder="e.g., Talent Nation"
              className="mt-1.5"
              aria-invalid={Boolean(errors.employerName) || undefined}
              aria-describedby={errors.employerName ? "salary-employer-error" : undefined}
              {...register("employerName")}
            />
            <FormFieldError id="salary-employer-error" message={errors.employerName?.message} />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="salary-amount">Monthly Salary Amount (₦)</Label>
              <Input
                id="salary-amount"
                inputMode="decimal"
                placeholder="e.g., 850000"
                className="tabular-money mt-1.5"
                aria-invalid={Boolean(errors.expectedSalaryNaira) || undefined}
                aria-describedby={errors.expectedSalaryNaira ? "salary-amount-error" : undefined}
                {...register("expectedSalaryNaira")}
              />
              <FormFieldError
                id="salary-amount-error"
                message={errors.expectedSalaryNaira?.message}
              />
            </div>

            <div>
              <Label htmlFor="salary-day">Expected Payday Day of Month</Label>
              <select
                id="salary-day"
                className="mt-1.5 flex h-11 w-full rounded-[10px] border border-input-border bg-white px-3.5 text-sm text-black transition-colors focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
                {...register("expectedSalaryDay", { valueAsNumber: true })}
              >
                {Array.from({ length: 31 }, (_, idx) => idx + 1).map((day) => (
                  <option key={day} value={day}>
                    Day {day} of month
                  </option>
                ))}
              </select>
              <FormFieldError id="salary-day-error" message={errors.expectedSalaryDay?.message} />
            </div>
          </div>

          <p className="rounded-xl bg-brand-50 px-3.5 py-2.5 text-xs text-brand-800">
            Expected date only — automatic splits execute only when an incoming salary deposit is
            confirmed on your dedicated account.
          </p>

          <div className="-mx-6 grid grid-cols-2 gap-3 border-t border-gray-100 px-6 pt-5 sm:-mx-8 sm:px-8">
            <Button type="button" variant="outline" size="lg" onClick={onClose}>
              Skip
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={updateSchedule.isPending}
            >
              Save &amp; Continue
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
