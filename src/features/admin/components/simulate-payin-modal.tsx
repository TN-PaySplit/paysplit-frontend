"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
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
import { useSimulateAdminPayIn, type AdminTestPayIn } from "@/features/admin/hooks";
import { simulatePayInSchema, type SimulatePayInFormValues } from "@/features/admin/schemas";
import { formatKoboToNaira, parseNairaInputToKobo } from "@/lib/money";
import { getErrorMessage, toast } from "@/lib/toast";

interface SimulatePayInModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  targetUserId: string;
  targetUserName: string;
  defaultSenderName?: string | null;
  onSuccess?: (result: AdminTestPayIn) => void;
}

export function SimulatePayInModal({
  open,
  onOpenChange,
  targetUserId,
  targetUserName,
  defaultSenderName,
  onSuccess,
}: SimulatePayInModalProps) {
  const simulateMutation = useSimulateAdminPayIn();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SimulatePayInFormValues>({
    resolver: zodResolver(simulatePayInSchema),
    defaultValues: {
      userId: targetUserId,
      amountNaira: "500000",
      senderName: defaultSenderName ?? "Admin Sandbox Payroll",
      triggerAutoSplit: true,
      notes: "",
    },
  });

  React.useEffect(() => {
    if (open) {
      reset({
        userId: targetUserId,
        amountNaira: "500000",
        senderName: defaultSenderName ?? "Admin Sandbox Payroll",
        triggerAutoSplit: true,
        notes: "",
      });
      simulateMutation.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, targetUserId, defaultSenderName]);

  const onSubmit = async (values: SimulatePayInFormValues) => {
    const amountMinor = parseNairaInputToKobo(values.amountNaira);
    if (!amountMinor) {
      return;
    }
    try {
      const created = await simulateMutation.mutateAsync({
        idempotencyKey: crypto.randomUUID(),
        payload: {
          userId: values.userId,
          amountMinor,
          senderName: values.senderName?.trim() || undefined,
          triggerAutoSplit: values.triggerAutoSplit,
          notes: values.notes?.trim() || undefined,
        },
      });
      toast.success({
        title: "Test salary credited",
        description: `Credited ${formatKoboToNaira(created.amountMinor ?? 0)} (${created.providerReference}).`,
      });
      onOpenChange(false);
      onSuccess?.(created);
    } catch (err) {
      toast.error({
        title: "Pay-in simulation failed",
        description: getErrorMessage(err, "Unable to credit test salary."),
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Trigger Test Salary Pay-In</DialogTitle>
          <DialogDescription>
            Credit a sandbox confirmed salary deposit directly into{" "}
            <span className="font-medium text-black">{targetUserName}</span>&apos;s Salary Account.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-4 space-y-4">
          <input type="hidden" {...register("userId")} />

          <div>
            <Label htmlFor="sim-modal-amount">Amount (NGN)</Label>
            <Input
              id="sim-modal-amount"
              placeholder="e.g. 500000"
              className="mt-1.5"
              aria-invalid={Boolean(errors.amountNaira) || undefined}
              aria-describedby={errors.amountNaira ? "sim-modal-amount-error" : undefined}
              {...register("amountNaira")}
            />
            <FormFieldError id="sim-modal-amount-error" message={errors.amountNaira?.message} />
          </div>

          <div>
            <Label htmlFor="sim-modal-sender">Employer / Sender Name</Label>
            <Input
              id="sim-modal-sender"
              placeholder="Talent Nation Ltd"
              className="mt-1.5"
              aria-invalid={Boolean(errors.senderName) || undefined}
              {...register("senderName")}
            />
            <FormFieldError message={errors.senderName?.message} />
          </div>

          <div>
            <Label htmlFor="sim-modal-notes">Notes (optional)</Label>
            <Input
              id="sim-modal-notes"
              placeholder="Q4 Sandbox verification run"
              className="mt-1.5"
              {...register("notes")}
            />
            <FormFieldError message={errors.notes?.message} />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-gray-150 bg-surface-subtle px-3.5 py-2.5 text-sm text-gray-850">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-gray-300 text-brand-700 focus:ring-brand-600"
              {...register("triggerAutoSplit")}
            />
            <span>Trigger customer&apos;s active split rules automatically</span>
          </label>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={simulateMutation.isPending}>
              Credit Test Salary
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
