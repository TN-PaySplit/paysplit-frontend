"use client";

import { AlertTriangle, Building2, Wallet } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FormFieldError, Input, Label } from "@/components/ui/input";
import { PrioritySlider } from "@/components/ui/priority-slider";
import {
  useCreateSplitRule,
  useUpdateSplitRule,
  type DestinationOption,
  type SplitRule,
} from "@/features/splits/hooks";
import {
  formatBpsToInputString,
  formatBpsToPercent,
  parsePercentageToBps,
  splitRuleFormSchema,
  type SplitRuleFormValues,
} from "@/features/splits/schemas";
import { formatKoboToNaira, parseNairaInputToKobo } from "@/lib/money";
import { getErrorMessage, toast } from "@/lib/toast";

interface SplitRuleFormModalProps {
  open: boolean;
  onClose: () => void;
  rule?: SplitRule | null;
  availableDestinations: DestinationOption[];
  existingRules: SplitRule[];
  salaryBaselineMinor: number;
  totalActivePercentageBps: number;
  currencyCode?: string;
  onSwitchToRule?: (rule: SplitRule) => void;
}

function getDefaultDestination(
  destinations: DestinationOption[]
): { destinationType: "WALLET" | "BENEFICIARY"; destinationId: string } {
  const availableWithoutRule = destinations.find((d) => !d.existingRuleId && d.active);
  const fallback = availableWithoutRule ?? destinations[0];
  return {
    destinationType: (fallback?.destinationType as "WALLET" | "BENEFICIARY") ?? "WALLET",
    destinationId: fallback?.destinationId ?? "",
  };
}

function SplitRuleFormBody({
  onClose,
  rule,
  availableDestinations,
  existingRules,
  salaryBaselineMinor,
  totalActivePercentageBps,
  currencyCode = "NGN",
  onSwitchToRule,
}: Omit<SplitRuleFormModalProps, "open">) {
  const isEditing = Boolean(rule);
  const createRule = useCreateSplitRule();
  const updateRule = useUpdateSplitRule(rule?.id ?? "");
  const activeMutation = isEditing ? updateRule : createRule;

  const initialDest = rule
    ? {
        destinationType: (rule.destinationType ?? "WALLET") as "WALLET" | "BENEFICIARY",
        destinationId: rule.destinationId ?? "",
      }
    : getDefaultDestination(availableDestinations);

  const {
    register,
    control,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<SplitRuleFormValues>({
    resolver: zodResolver(splitRuleFormSchema),
    defaultValues: {
      name: rule?.name ?? "",
      destinationType: initialDest.destinationType,
      destinationId: initialDest.destinationId,
      allocationType: (rule?.allocationType ?? "PERCENTAGE") as "FIXED" | "PERCENTAGE",
      fixedAmountNaira:
        rule?.allocationType === "FIXED" && rule.fixedAmountMinor
          ? String(rule.fixedAmountMinor / 100)
          : "",
      percentageText:
        rule?.allocationType === "PERCENTAGE" && rule.percentageBps
          ? formatBpsToInputString(rule.percentageBps)
          : "",
      priority: rule?.priority ?? 1,
      status: (rule?.status ?? "ACTIVE") as "ACTIVE" | "PAUSED",
    },
  });

  const selectedType = useWatch({ control, name: "destinationType" });
  const selectedDestId = useWatch({ control, name: "destinationId" });
  const allocationType = useWatch({ control, name: "allocationType" });
  const fixedAmountNaira = useWatch({ control, name: "fixedAmountNaira" });
  const percentageText = useWatch({ control, name: "percentageText" });
  const priority = useWatch({ control, name: "priority" });
  const status = useWatch({ control, name: "status" });

  const filteredDestinations = availableDestinations.filter(
    (d) => d.destinationType === selectedType
  );
  const selectedDestination = availableDestinations.find(
    (d) => d.destinationType === selectedType && d.destinationId === selectedDestId
  );

  const conflictingExistingRule = !isEditing
    ? existingRules.find(
        (r) => r.destinationType === selectedType && r.destinationId === selectedDestId
      )
    : undefined;

  const currentRuleBps =
    isEditing && rule?.status === "ACTIVE" && rule.allocationType === "PERCENTAGE"
      ? (rule.percentageBps ?? 0)
      : 0;
  const remainingBps = Math.max(0, 10_000 - (totalActivePercentageBps - currentRuleBps));

  const parsedBps =
    allocationType === "PERCENTAGE" ? parsePercentageToBps(percentageText ?? "") : null;
  const parsedFixedKobo =
    allocationType === "FIXED" ? parseNairaInputToKobo(fixedAmountNaira ?? "") : null;

  const liveEstimatedMinor =
    allocationType === "PERCENTAGE" && parsedBps && salaryBaselineMinor > 0
      ? Math.floor((salaryBaselineMinor * parsedBps) / 10_000)
      : allocationType === "FIXED" && parsedFixedKobo
        ? parsedFixedKobo
        : null;

  const onSubmit = async (values: SplitRuleFormValues) => {
    const fixedMinor =
      values.allocationType === "FIXED"
        ? (parseNairaInputToKobo(values.fixedAmountNaira ?? "") ?? undefined)
        : undefined;
    const pctBps =
      values.allocationType === "PERCENTAGE"
        ? (parsePercentageToBps(values.percentageText ?? "") ?? undefined)
        : undefined;

    try {
      if (isEditing && rule?.id) {
        await updateRule.mutateAsync({
          name: values.name.trim(),
          allocationType: values.allocationType,
          fixedAmountMinor: fixedMinor,
          percentageBps: pctBps,
          priority: values.priority,
          status: values.status,
        });
        toast.success({
          title: "Split rule updated",
          description: `${values.name.trim()} changes saved.`,
        });
      } else {
        await createRule.mutateAsync({
          name: values.name.trim(),
          destinationType: values.destinationType,
          destinationId: values.destinationId,
          allocationType: values.allocationType,
          fixedAmountMinor: fixedMinor,
          percentageBps: pctBps,
          priority: values.priority,
          status: values.status,
        });
        toast.success({
          title: "Split rule created",
          description: `${values.name.trim()} added to your active salary rules.`,
        });
      }
      onClose();
    } catch (err) {
      toast.error({
        title: isEditing ? "Could not update split rule" : "Could not save split rule",
        description: getErrorMessage(err, "Could not save split rule. Please try again."),
      });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-5" noValidate>

      <div>
        <Label htmlFor="split-rule-name">Rule Name *</Label>
        <Input
          id="split-rule-name"
          placeholder="e.g. Emergency Buffer or Mom Allowance"
          className="mt-1.5"
          aria-invalid={Boolean(errors.name)}
          {...register("name")}
        />
        <FormFieldError message={errors.name?.message} />
      </div>

      {/* Destination Type + Target */}
      {!isEditing ? (
        <div className="space-y-3">
          <Label>Destination *</Label>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { value: "WALLET", label: "Internal Wallet", Icon: Wallet },
                { value: "BENEFICIARY", label: "Bank Beneficiary", Icon: Building2 },
              ] as const
            ).map(({ value, label, Icon }) => {
              const active = selectedType === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    setValue("destinationType", value, { shouldValidate: true });
                    const candidates = availableDestinations.filter(
                      (d) => d.destinationType === value
                    );
                    const preferred = candidates.find((d) => !d.existingRuleId) ?? candidates[0];
                    setValue("destinationId", preferred?.destinationId ?? "", {
                      shouldValidate: true,
                    });
                  }}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-brand-600 ${
                    active
                      ? "border-brand-600 bg-brand-50 text-brand-800"
                      : "border-gray-150 bg-white text-gray-700 hover:bg-surface-subtle"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {label}
                </button>
              );
            })}
          </div>

          <div>
            <Label htmlFor="split-rule-destination" className="sr-only">
              Select Destination
            </Label>
            <select
              id="split-rule-destination"
              aria-label="Select destination"
              className="flex h-11 w-full rounded-[10px] border border-input-border bg-white px-3.5 text-sm text-black focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
              value={selectedDestId}
              onChange={(e) =>
                setValue("destinationId", e.target.value, { shouldValidate: true })
              }
            >
              <option value="">
                {filteredDestinations.length === 0
                  ? `No ${selectedType === "WALLET" ? "wallets" : "beneficiaries"} available`
                  : "Choose destination..."}
              </option>
              {filteredDestinations.map((dest) => (
                <option key={dest.destinationId} value={dest.destinationId}>
                  {dest.name} ({dest.subtitle})
                  {dest.existingRuleName ? ` — Rule: ${dest.existingRuleName}` : ""}
                </option>
              ))}
            </select>
            <FormFieldError message={errors.destinationId?.message} />
          </div>

          {conflictingExistingRule ? (
            <div
              role="status"
              className="flex flex-col justify-between gap-2.5 rounded-xl border border-warning-accent/40 bg-warning-bg px-3.5 py-3 text-xs text-warning-text sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  This destination already has rule{" "}
                  <strong>{conflictingExistingRule.name}</strong>. PaySplit enforces one rule per
                  destination.
                </span>
              </div>
              {onSwitchToRule ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="shrink-0 bg-white"
                  onClick={() => onSwitchToRule(conflictingExistingRule)}
                >
                  Reconfigure Existing Rule
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : (
        <div className="rounded-xl border border-gray-150 bg-surface-subtle px-4 py-3 text-sm">
          <p className="text-xs font-medium text-gray-700">Destination</p>
          <p className="mt-0.5 font-semibold text-black">{rule?.destinationName}</p>
          <p className="text-xs text-gray-700">{rule?.destinationSubtitle}</p>
        </div>
      )}

      {/* Allocation Method + Value */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label>Allocation Method *</Label>
          <span className="text-xs text-gray-700">
            Remaining % budget:{" "}
            <strong className="text-black">{formatBpsToPercent(remainingBps)}</strong>
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {(
            [
              { value: "PERCENTAGE", label: "Percentage (%)" },
              { value: "FIXED", label: "Fixed Amount (₦)" },
            ] as const
          ).map((opt) => {
            const active = allocationType === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setValue("allocationType", opt.value, { shouldValidate: true })}
                className={`rounded-xl border px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-brand-600 ${
                  active
                    ? "border-brand-600 bg-brand-50 text-brand-800"
                    : "border-gray-150 bg-white text-gray-700 hover:bg-surface-subtle"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {allocationType === "PERCENTAGE" ? (
          <div>
            <Label htmlFor="split-percentage">Percentage of Salary (%) *</Label>
            <Input
              id="split-percentage"
              type="text"
              inputMode="decimal"
              placeholder="e.g. 15 or 12.5"
              className="mt-1.5"
              aria-invalid={Boolean(errors.percentageText)}
              {...register("percentageText")}
            />
            <FormFieldError message={errors.percentageText?.message} />
          </div>
        ) : (
          <div>
            <Label htmlFor="split-fixed-amount">Fixed Amount (₦) *</Label>
            <Input
              id="split-fixed-amount"
              type="text"
              inputMode="decimal"
              placeholder="e.g. 50,000"
              className="mt-1.5"
              aria-invalid={Boolean(errors.fixedAmountNaira)}
              {...register("fixedAmountNaira")}
            />
            <FormFieldError message={errors.fixedAmountNaira?.message} />
          </div>
        )}

        {liveEstimatedMinor && liveEstimatedMinor > 0 ? (
          <p className="text-xs text-gray-700">
            Estimated allocation per salary:{" "}
            <strong className="tabular-money text-black">
              {formatKoboToNaira(liveEstimatedMinor, { currency: currencyCode })}
            </strong>
          </p>
        ) : null}
      </div>

      {/* Priority Slider 1..10 */}
      <div>
        <Label htmlFor="split-rule-priority" className="mb-2 block">
          Execution Priority (1 runs first)
        </Label>
        <PrioritySlider
          id="split-rule-priority"
          value={priority}
          onChange={(nextPriority) =>
            setValue("priority", nextPriority, { shouldValidate: true })
          }
        />
        <FormFieldError message={errors.priority?.message} />
      </div>

      {/* Status */}
      <div>
        <Label htmlFor="split-rule-status">Rule Status</Label>
        <select
          id="split-rule-status"
          className="mt-1.5 flex h-11 w-full rounded-[10px] border border-input-border bg-white px-3.5 text-sm text-black focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
          value={status}
          onChange={(e) =>
            setValue("status", e.target.value as "ACTIVE" | "PAUSED", { shouldValidate: true })
          }
        >
          <option value="ACTIVE">Active (Runs automatically on salary deposits)</option>
          <option value="PAUSED">Paused (Skipped until resumed)</option>
        </select>
      </div>

      {selectedDestination && !selectedDestination.active ? (
        <p className="text-xs text-warning-text">
          Note: This destination is currently paused or inactive. Resume it before running splits.
        </p>
      ) : null}

      <DialogFooter className="border-t border-gray-100 pt-4 sm:justify-between">
        <Button
          type="button"
          variant="outline"
          size="md"
          className="w-full sm:flex-1"
          onClick={onClose}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          variant="primary"
          size="md"
          className="w-full sm:flex-1"
          disabled={Boolean(conflictingExistingRule)}
          isLoading={activeMutation.isPending}
        >
          {isEditing ? "Save Changes" : "Save Split Rule"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function SplitRuleFormModal({
  open,
  onClose,
  rule,
  availableDestinations,
  existingRules,
  salaryBaselineMinor,
  totalActivePercentageBps,
  currencyCode,
  onSwitchToRule,
}: SplitRuleFormModalProps) {
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => (!nextOpen ? onClose() : undefined)}>
      <DialogContent className="max-h-[90vh] max-w-[560px] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{rule ? "Edit Split Rule" : "Add New Split Rule"}</DialogTitle>
          <DialogDescription>
            {rule
              ? "Adjust percentage, fixed amount, execution priority, or active status."
              : "Route a percentage or fixed amount of every confirmed salary deposit automatically."}
          </DialogDescription>
        </DialogHeader>

        {open ? (
          <SplitRuleFormBody
            key={rule ? `edit-${rule.id}` : "create-split-rule"}
            onClose={onClose}
            rule={rule}
            availableDestinations={availableDestinations}
            existingRules={existingRules}
            salaryBaselineMinor={salaryBaselineMinor}
            totalActivePercentageBps={totalActivePercentageBps}
            currencyCode={currencyCode}
            onSwitchToRule={onSwitchToRule}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
