"use client";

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
  useCreateWallet,
  useUpdateWallet,
  type WalletSummary,
} from "@/features/destinations/hooks";
import {
  WALLET_ACCENT_SWATCHES,
  WALLET_CATEGORIES,
  walletFormSchema,
  type BackendWalletCategory,
  type WalletFormValues,
} from "@/features/destinations/schemas";
import { parseNairaInputToKobo } from "@/lib/money";
import { getErrorMessage, toast } from "@/lib/toast";

interface WalletFormModalProps {
  open: boolean;
  onClose: () => void;
  wallet?: {
    id: string;
    name: string;
    category: BackendWalletCategory;
    accentColor: string;
    targetAmountMinor?: number | null;
  } | null;
  onSaved?: (walletId: string) => void;
}

function getInitialTargetNaira(targetAmountMinor?: number | null): string {
  if (!targetAmountMinor || targetAmountMinor <= 0) {
    return "";
  }
  return String(targetAmountMinor / 100);
}

function WalletFormBody({
  onClose,
  wallet,
  onSaved,
}: {
  onClose: () => void;
  wallet?: WalletFormModalProps["wallet"];
  onSaved?: (walletId: string) => void;
}) {
  const isEditing = Boolean(wallet);
  const createWallet = useCreateWallet();
  const updateWallet = useUpdateWallet(wallet?.id ?? "");
  const activeMutation = isEditing ? updateWallet : createWallet;

  const {
    register,
    control,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<WalletFormValues>({
    resolver: zodResolver(walletFormSchema),
    defaultValues: {
      name: wallet?.name ?? "",
      category: wallet?.category ?? "EMERGENCY",
      accentColor: wallet?.accentColor ?? "#2689D4",
      noTarget: wallet ? !wallet.targetAmountMinor : false,
      targetAmountNaira: getInitialTargetNaira(wallet?.targetAmountMinor),
    },
  });

  const noTarget = useWatch({ control, name: "noTarget" });
  const selectedColor = useWatch({ control, name: "accentColor" });

  const onSubmit = async (values: WalletFormValues) => {
    const targetAmountMinor = values.noTarget
      ? undefined
      : (parseNairaInputToKobo(values.targetAmountNaira ?? "") ?? undefined);

    try {
      if (isEditing && wallet) {
        const updated = await updateWallet.mutateAsync({
          name: values.name.trim(),
          category: values.category,
          accentColor: values.accentColor,
          targetAmountMinor,
        });
        toast.success({
          title: "Wallet updated",
          description: `${values.name.trim()} changes saved.`,
        });
        onSaved?.(updated.id ?? wallet.id);
      } else {
        const created: WalletSummary = await createWallet.mutateAsync({
          name: values.name.trim(),
          category: values.category,
          accentColor: values.accentColor,
          targetAmountMinor,
        });
        toast.success({
          title: "Wallet created",
          description: `${values.name.trim()} is ready for salary allocations.`,
        });
        if (created.id) {
          onSaved?.(created.id);
        }
      }
      onClose();
    } catch (err) {
      toast.error({
        title: isEditing ? "Could not update wallet" : "Could not create wallet",
        description: getErrorMessage(err, "Could not save wallet. Please try again."),
      });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-5" noValidate>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="wallet-name">Wallet Name *</Label>
          <Input
            id="wallet-name"
            placeholder="e.g Children school fees"
            className="mt-1.5"
            aria-invalid={Boolean(errors.name)}
            {...register("name")}
          />
          <FormFieldError message={errors.name?.message} />
        </div>

        <div>
          <Label htmlFor="wallet-category">Select Category</Label>
          <select
            id="wallet-category"
            className="mt-1.5 flex h-11 w-full rounded-[10px] border border-input-border bg-white px-3.5 text-sm text-black focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
            {...register("category")}
          >
            {WALLET_CATEGORIES.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>
          <FormFieldError message={errors.category?.message} />
        </div>

        <div>
          <Label htmlFor="wallet-target">Budget Target Amount (₦)</Label>
          <Input
            id="wallet-target"
            type="text"
            inputMode="decimal"
            disabled={noTarget}
            placeholder="e.g 1,500,000"
            className="mt-1.5"
            aria-invalid={Boolean(errors.targetAmountNaira)}
            {...register("targetAmountNaira")}
          />
          <label className="mt-2.5 inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-gray-800">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
              checked={noTarget}
              onChange={(event) => {
                const checked = event.target.checked;
                setValue("noTarget", checked, { shouldValidate: true });
                if (checked) {
                  setValue("targetAmountNaira", "", { shouldValidate: true });
                }
              }}
            />
            No Targeted Amount
          </label>
          <FormFieldError message={errors.targetAmountNaira?.message} />
        </div>

        <div>
          <Label htmlFor="wallet-accent">Accent Color</Label>
          <div className="relative mt-1.5">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 rounded-full border border-gray-200"
              style={{ backgroundColor: selectedColor }}
            />
            <select
              id="wallet-accent"
              aria-label="Accent Color"
              className="flex h-11 w-full rounded-[10px] border border-input-border bg-white pr-3.5 pl-11 text-sm text-black focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
              value={selectedColor}
              onChange={(event) =>
                setValue("accentColor", event.target.value, { shouldValidate: true })
              }
            >
              {WALLET_ACCENT_SWATCHES.map((swatch) => (
                <option key={swatch.hex} value={swatch.hex}>
                  {swatch.label}
                </option>
              ))}
            </select>
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            {WALLET_ACCENT_SWATCHES.map((swatch) => {
              const active = swatch.hex.toUpperCase() === selectedColor.toUpperCase();
              return (
                <button
                  key={swatch.hex}
                  type="button"
                  aria-label={`Select ${swatch.label} accent color`}
                  aria-pressed={active}
                  onClick={() =>
                    setValue("accentColor", swatch.hex, { shouldValidate: true })
                  }
                  className={`h-4 w-4 rounded-full border transition-transform ${
                    active
                      ? "scale-110 border-black ring-2 ring-brand-200"
                      : "border-gray-200 hover:scale-105"
                  }`}
                  style={{ backgroundColor: swatch.hex }}
                />
              );
            })}
          </div>
          <FormFieldError message={errors.accentColor?.message} />
        </div>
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
          isLoading={activeMutation.isPending}
        >
          {isEditing ? "Save Changes" : "Save Wallet"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function WalletFormModal({ open, onClose, wallet, onSaved }: WalletFormModalProps) {
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => (!nextOpen ? onClose() : undefined)}>
      <DialogContent className="max-w-[540px]">
        <DialogHeader className="text-center sm:text-center">
          <DialogTitle>{wallet ? "Edit Wallet" : "Create New Wallet"}</DialogTitle>
          <DialogDescription>
            {wallet
              ? "Update this internal ledger wallet name, category, or savings goal."
              : "Create an internal PaySplit wallet to allocate salary funds toward a goal."}
          </DialogDescription>
        </DialogHeader>

        {open ? (
          <WalletFormBody
            key={wallet ? `edit-${wallet.id}` : "create-wallet"}
            onClose={onClose}
            wallet={wallet}
            onSaved={onSaved}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
