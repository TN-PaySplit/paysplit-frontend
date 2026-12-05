"use client";

import { CheckCircle2, Loader2 } from "lucide-react";
import { useMemo } from "react";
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
import {
  useBanks,
  useCreateBeneficiary,
  useResolveBankAccount,
  useUpdateBeneficiary,
  type BeneficiarySummary,
} from "@/features/destinations/hooks";
import {
  BENEFICIARY_CATEGORIES,
  createBeneficiarySchema,
  updateBeneficiarySchema,
  type CreateBeneficiaryFormValues,
  type UpdateBeneficiaryFormValues,
} from "@/features/destinations/schemas";
import { ApiError } from "@/lib/api/problem-detail";

interface BeneficiaryFormModalProps {
  open: boolean;
  onClose: () => void;
  beneficiary?: BeneficiarySummary | null;
  onSaved?: (beneficiaryId: string) => void;
}

function CreateBeneficiaryBody({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved?: (beneficiaryId: string) => void;
}) {
  const banksQuery = useBanks("NG");
  const uniqueBanks = useMemo(() => {
    const seen = new Set<string>();
    return (banksQuery.data ?? []).filter((bank) => {
      const code = bank.code?.trim();
      if (!code || seen.has(code)) {
        return false;
      }
      seen.add(code);
      return true;
    });
  }, [banksQuery.data]);
  const createBeneficiary = useCreateBeneficiary();

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateBeneficiaryFormValues>({
    resolver: zodResolver(createBeneficiarySchema),
    defaultValues: {
      bankCode: "",
      accountNumber: "",
      category: "Rent",
      narration: "",
    },
  });

  const selectedBankCode = useWatch({ control, name: "bankCode" }) ?? "";
  const enteredAccountNumber = useWatch({ control, name: "accountNumber" }) ?? "";
  const resolveQuery = useResolveBankAccount(selectedBankCode, enteredAccountNumber);
  const resolvedAccountName = resolveQuery.data?.accountName;

  const isTenDigits = /^\d{10}$/.test(enteredAccountNumber.trim());

  const onSubmit = async (values: CreateBeneficiaryFormValues) => {
    try {
      const created = await createBeneficiary.mutateAsync({
        bankCode: values.bankCode,
        accountNumber: values.accountNumber.trim(),
        category: values.category,
        narration: values.narration?.trim() || undefined,
      });
      if (created.id) {
        onSaved?.(created.id);
      }
      onClose();
    } catch {
      // Mutation error banner rendered inline.
    }
  };

  const apiError =
    createBeneficiary.error instanceof ApiError
      ? createBeneficiary.error.message
      : createBeneficiary.error
        ? "Could not save beneficiary. Please check account details."
        : null;

  const resolveError =
    resolveQuery.error instanceof ApiError
      ? resolveQuery.error.message
      : resolveQuery.isError
        ? "Could not verify account details with Paystack."
        : null;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
      {apiError ? (
        <div
          role="alert"
          className="rounded-xl border border-danger-accent/25 bg-danger-bg px-3.5 py-2.5 text-sm text-danger-text"
        >
          {apiError}
        </div>
      ) : null}

      <div>
        <Label htmlFor="beneficiary-bank">Bank Name *</Label>
        <select
          id="beneficiary-bank"
          aria-invalid={Boolean(errors.bankCode)}
          className="mt-1.5 flex h-11 w-full rounded-[10px] border border-input-border bg-white px-3.5 text-sm text-black focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
          {...register("bankCode")}
        >
          <option value="">
            {banksQuery.isLoading ? "Loading Nigerian banks..." : "Select bank (e.g GTBank)"}
          </option>
          {uniqueBanks.map((bank, idx) => (
            <option key={`${bank.code ?? "bank"}-${bank.slug ?? idx}`} value={bank.code}>
              {bank.name}
            </option>
          ))}
        </select>
        <FormFieldError message={errors.bankCode?.message} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="beneficiary-account-number">Account Number (10 Digits)</Label>
          <Input
            id="beneficiary-account-number"
            type="text"
            inputMode="numeric"
            maxLength={10}
            placeholder="e.g 0123456789"
            className="mt-1.5"
            aria-invalid={Boolean(errors.accountNumber || resolveError)}
            {...register("accountNumber")}
          />
          <FormFieldError message={errors.accountNumber?.message} />

          {selectedBankCode && isTenDigits ? (
            <div className="mt-2 min-h-[20px] text-xs" aria-live="polite">
              {resolveQuery.isFetching ? (
                <span className="inline-flex items-center gap-1.5 text-gray-700">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Verifying account name...
                </span>
              ) : resolvedAccountName ? (
                <span
                  data-testid="resolved-account-name"
                  className="inline-flex items-center gap-1.5 font-medium text-success-text"
                >
                  {resolvedAccountName}
                  <CheckCircle2 className="h-4 w-4 text-success-accent" aria-hidden="true" />
                </span>
              ) : resolveError ? (
                <span className="text-danger-text">{resolveError}</span>
              ) : null}
            </div>
          ) : null}
        </div>

        <div>
          <Label htmlFor="beneficiary-category">Select Category</Label>
          <select
            id="beneficiary-category"
            className="mt-1.5 flex h-11 w-full rounded-[10px] border border-input-border bg-white px-3.5 text-sm text-black focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
            {...register("category")}
          >
            {BENEFICIARY_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          <FormFieldError message={errors.category?.message} />
        </div>
      </div>

      <div>
        <Label htmlFor="beneficiary-narration">Payment Narration / Reference Note (optional)</Label>
        <Input
          id="beneficiary-narration"
          placeholder="e.g., payment for rent"
          className="mt-1.5"
          aria-invalid={Boolean(errors.narration)}
          {...register("narration")}
        />
        <FormFieldError message={errors.narration?.message} />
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
          isLoading={createBeneficiary.isPending}
          disabled={!resolvedAccountName || resolveQuery.isFetching}
        >
          Save Beneficiary
        </Button>
      </DialogFooter>
    </form>
  );
}

function EditBeneficiaryBody({
  beneficiary,
  onClose,
  onSaved,
}: {
  beneficiary: BeneficiarySummary;
  onClose: () => void;
  onSaved?: (beneficiaryId: string) => void;
}) {
  const updateBeneficiary = useUpdateBeneficiary(beneficiary.id ?? "");

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<UpdateBeneficiaryFormValues>({
    resolver: zodResolver(updateBeneficiarySchema),
    defaultValues: {
      category: beneficiary.category ?? "Rent",
      narration: beneficiary.narration ?? "",
      status: beneficiary.status === "PAUSED" ? "PAUSED" : "ACTIVE",
    },
  });

  const onSubmit = async (values: UpdateBeneficiaryFormValues) => {
    try {
      const updated = await updateBeneficiary.mutateAsync({
        category: values.category,
        narration: values.narration?.trim() || undefined,
        status: values.status,
      });
      if (updated.id) {
        onSaved?.(updated.id);
      }
      onClose();
    } catch {
      // Mutation error banner rendered inline.
    }
  };

  const apiError =
    updateBeneficiary.error instanceof ApiError
      ? updateBeneficiary.error.message
      : updateBeneficiary.error
        ? "Could not update beneficiary."
        : null;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
      {apiError ? (
        <div
          role="alert"
          className="rounded-xl border border-danger-accent/25 bg-danger-bg px-3.5 py-2.5 text-sm text-danger-text"
        >
          {apiError}
        </div>
      ) : null}

      <div className="rounded-xl border border-gray-150 bg-surface-subtle p-3.5 text-sm">
        <p className="font-semibold text-black">{beneficiary.accountName}</p>
        <p className="mt-0.5 text-xs text-gray-700">
          {beneficiary.bankName} · {beneficiary.maskedAccountNumber}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="edit-ben-category">Category</Label>
          <select
            id="edit-ben-category"
            className="mt-1.5 flex h-11 w-full rounded-[10px] border border-input-border bg-white px-3.5 text-sm text-black focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
            {...register("category")}
          >
            {BENEFICIARY_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          <FormFieldError message={errors.category?.message} />
        </div>

        <div>
          <Label htmlFor="edit-ben-status">Payout Status</Label>
          <select
            id="edit-ben-status"
            className="mt-1.5 flex h-11 w-full rounded-[10px] border border-input-border bg-white px-3.5 text-sm text-black focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
            {...register("status")}
          >
            <option value="ACTIVE">Active</option>
            <option value="PAUSED">Paused</option>
          </select>
          <FormFieldError message={errors.status?.message} />
        </div>
      </div>

      <div>
        <Label htmlFor="edit-ben-narration">Payment Narration (optional)</Label>
        <Input
          id="edit-ben-narration"
          placeholder="e.g., payment for rent"
          className="mt-1.5"
          aria-invalid={Boolean(errors.narration)}
          {...register("narration")}
        />
        <FormFieldError message={errors.narration?.message} />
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
          isLoading={updateBeneficiary.isPending}
        >
          Save Changes
        </Button>
      </DialogFooter>
    </form>
  );
}

export function BeneficiaryFormModal({
  open,
  onClose,
  beneficiary,
  onSaved,
}: BeneficiaryFormModalProps) {
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => (!nextOpen ? onClose() : undefined)}>
      <DialogContent className="max-w-[540px]">
        <DialogHeader className="text-center sm:text-center">
          <DialogTitle>
            {beneficiary ? "Edit Beneficiary" : "Add Recipient/Beneficiary"}
          </DialogTitle>
          <DialogDescription>
            {beneficiary
              ? "Update category, payment narration, or active status for this bank recipient."
              : "Verify a Nigerian bank account via Paystack NUBAN lookup to add a payout recipient."}
          </DialogDescription>
        </DialogHeader>

        {open ? (
          beneficiary ? (
            <EditBeneficiaryBody
              key={`edit-ben-${beneficiary.id}`}
              beneficiary={beneficiary}
              onClose={onClose}
              onSaved={onSaved}
            />
          ) : (
            <CreateBeneficiaryBody key="create-ben" onClose={onClose} onSaved={onSaved} />
          )
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
