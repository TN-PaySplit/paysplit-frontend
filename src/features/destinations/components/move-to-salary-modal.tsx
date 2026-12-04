"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRightLeft } from "lucide-react";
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
import { useMoveToSalary } from "@/features/destinations/hooks";
import {
  moveToSalarySchema,
  type MoveToSalaryFormValues,
} from "@/features/destinations/schemas";
import { ApiError } from "@/lib/api/problem-detail";
import { formatKoboToNaira, parseNairaInputToKobo } from "@/lib/money";

interface MoveToSalaryModalProps {
  open: boolean;
  onClose: () => void;
  walletId: string;
  walletName: string;
  availableBalanceMinor: number;
  onMoved?: () => void;
}

function MoveToSalaryBody({
  onClose,
  walletId,
  walletName,
  availableBalanceMinor,
  onMoved,
}: Omit<MoveToSalaryModalProps, "open">) {
  const moveToSalary = useMoveToSalary(walletId);
  const [idempotencyKey] = useState(() => crypto.randomUUID());

  const {
    register,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<MoveToSalaryFormValues>({
    resolver: zodResolver(moveToSalarySchema),
    defaultValues: {
      amountNaira: "",
      description: "",
    },
  });

  const onSubmit = async (values: MoveToSalaryFormValues) => {
    const amountMinor = parseNairaInputToKobo(values.amountNaira);
    if (!amountMinor || amountMinor <= 0) {
      return;
    }

    try {
      await moveToSalary.mutateAsync({
        amountMinor,
        idempotencyKey,
        description: values.description?.trim() || undefined,
      });
      onMoved?.();
      onClose();
    } catch {
      // Inline error banner handles display.
    }
  };

  const apiError =
    moveToSalary.error instanceof ApiError
      ? moveToSalary.error.message
      : moveToSalary.error
        ? "Unable to transfer funds back to your salary account right now."
        : null;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
      <div className="flex items-center justify-between rounded-xl border border-brand-100 bg-brand-50/60 px-4 py-3 text-sm">
        <span className="text-gray-700">Available in {walletName}</span>
        <span className="tabular-money font-semibold text-black">
          {formatKoboToNaira(availableBalanceMinor)}
        </span>
      </div>

      {apiError ? (
        <div
          role="alert"
          className="rounded-xl border border-danger-accent/25 bg-danger-bg px-3.5 py-2.5 text-sm text-danger-text"
        >
          {apiError}
        </div>
      ) : null}

      <div>
        <div className="flex items-center justify-between">
          <Label htmlFor="move-amount">Amount to Move (₦) *</Label>
          {availableBalanceMinor > 0 ? (
            <button
              type="button"
              onClick={() =>
                setValue("amountNaira", String(availableBalanceMinor / 100), {
                  shouldValidate: true,
                })
              }
              className="text-xs font-medium text-brand-700 hover:underline focus-visible:outline-2 focus-visible:outline-brand-600"
            >
              Use full balance
            </button>
          ) : null}
        </div>
        <Input
          id="move-amount"
          type="text"
          inputMode="decimal"
          placeholder="e.g 25,000"
          className="mt-1.5"
          aria-invalid={Boolean(errors.amountNaira)}
          {...register("amountNaira")}
        />
        <FormFieldError message={errors.amountNaira?.message} />
      </div>

      <div>
        <Label htmlFor="move-note">Reference Note (optional)</Label>
        <Input
          id="move-note"
          placeholder="e.g., Moving funds back to salary pool"
          className="mt-1.5"
          aria-invalid={Boolean(errors.description)}
          {...register("description")}
        />
        <FormFieldError message={errors.description?.message} />
      </div>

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
          isLoading={moveToSalary.isPending}
          disabled={availableBalanceMinor <= 0}
        >
          Move to Salary Account
        </Button>
      </DialogFooter>
    </form>
  );
}

export function MoveToSalaryModal({
  open,
  onClose,
  walletId,
  walletName,
  availableBalanceMinor,
  onMoved,
}: MoveToSalaryModalProps) {
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => (!nextOpen ? onClose() : undefined)}>
      <DialogContent className="max-w-[480px]">
        <DialogHeader className="text-center sm:text-center">
          <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <ArrowRightLeft className="h-5 w-5" aria-hidden="true" />
          </div>
          <DialogTitle>Move Funds to Salary Account</DialogTitle>
          <DialogDescription>
            Return internal wallet funds back to your main PaySplit salary balance using an
            atomic double-entry transfer.
          </DialogDescription>
        </DialogHeader>

        {open ? (
          <MoveToSalaryBody
            key={`move-${walletId}`}
            onClose={onClose}
            walletId={walletId}
            walletName={walletName}
            availableBalanceMinor={availableBalanceMinor}
            onMoved={onMoved}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
