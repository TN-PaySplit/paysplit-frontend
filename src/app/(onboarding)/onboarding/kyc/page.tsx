"use client";

import { Check, FlaskConical, UploadCloud } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ErrorBanner, LoadingSkeleton } from "@/components/shared/state-primitives";
import { Button } from "@/components/ui/button";
import { FormFieldError, Input, Label } from "@/components/ui/input";
import { SegmentedTabs, type SegmentedTabOption } from "@/components/ui/tabs";
import { useCurrentUser } from "@/features/auth/hooks";
import { KycWizardShell } from "@/features/onboarding/components/kyc-wizard-shell";
import { useVerifyIdentity } from "@/features/onboarding/hooks";
import {
  internationalIdentitySchema,
  nigeriaIdentitySchema,
} from "@/features/onboarding/schemas";
import { ApiError } from "@/lib/api/problem-detail";
import { getErrorMessage, toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

type VerificationRegion = "NG" | "INTL";
type NigeriaMethod = "BVN" | "NIN";
type InternationalMethod = "PASSPORT" | "DRIVERS_LICENSE";

const DOJAH_SANDBOX_BVN = "22222222222";
const DOJAH_SANDBOX_NIN = "70123456789";

const SANDBOX_TEST_CREDENTIALS: ReadonlyArray<{
  method: NigeriaMethod;
  value: string;
}> = [
  { method: "BVN", value: DOJAH_SANDBOX_BVN },
  { method: "NIN", value: DOJAH_SANDBOX_NIN },
];

const NIGERIA_TABS: readonly SegmentedTabOption<NigeriaMethod>[] = [
  { value: "BVN", label: "Bank Verification Number (BVN)" },
  { value: "NIN", label: "National ID (NIN)" },
];

const INTL_TABS: readonly SegmentedTabOption<InternationalMethod>[] = [
  { value: "PASSPORT", label: "Passport" },
  { value: "DRIVERS_LICENSE", label: "Driver's License" },
];

export default function OnboardingKycPage() {
  const router = useRouter();
  const { data: user, isLoading, error } = useCurrentUser();
  const verifyIdentity = useVerifyIdentity();

  const [selectedRegion, setSelectedRegion] = useState<VerificationRegion | null>(null);
  const [nigeriaMethod, setNigeriaMethod] = useState<NigeriaMethod>("BVN");
  const [intlMethod, setIntlMethod] = useState<InternationalMethod>("PASSPORT");
  const [idValue, setIdValue] = useState("");
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (error instanceof ApiError && error.status === 401) {
      router.replace("/login");
    }
  }, [error, router]);

  const region: VerificationRegion =
    selectedRegion ?? (user?.countryCode && user.countryCode !== "NG" ? "INTL" : "NG");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldError(undefined);
    setSubmitError(null);

    const activeIdType = region === "NG" ? nigeriaMethod : intlMethod;

    if (region === "NG") {
      const parsed = nigeriaIdentitySchema.safeParse({ idType: nigeriaMethod, idValue });
      if (!parsed.success) {
        setFieldError(parsed.error.issues[0]?.message ?? "Enter a valid 11-digit number");
        return;
      }
    } else {
      const parsed = internationalIdentitySchema.safeParse({ idType: intlMethod, idValue });
      if (!parsed.success) {
        setFieldError(parsed.error.issues[0]?.message ?? "Enter a valid document number");
        return;
      }
    }

    try {
      const response = await verifyIdentity.mutateAsync({
        regionCode: region === "NG" ? "NG" : (user?.countryCode ?? "INTL"),
        idType: activeIdType,
        idValue: idValue.trim(),
      });
      if (response.kycStatus === "APPROVED") {
        toast.success({ title: "Identity approved", description: response.message });
        router.push("/dashboard");
      } else {
        router.push("/onboarding/liveness");
      }
    } catch (err) {
      const message = getErrorMessage(err, "Unable to verify identity identifier.");
      setSubmitError(message);
      toast.error({
        title: "Identity verification failed",
        description: message,
      });
    }
  };

  if (isLoading || (error instanceof ApiError && error.status === 401)) {
    return (
      <KycWizardShell
        currentStep="identity"
        userName="Loading..."
        previousHref="/onboarding/profile"
      >
        <LoadingSkeleton rows={4} label="Loading identity verification" />
      </KycWizardShell>
    );
  }

  return (
    <KycWizardShell
      currentStep="identity"
      userName={user?.firstName ?? "Account"}
      previousHref="/onboarding/profile"
    >
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-black">
          Select Verification Region
        </h2>
        <p className="mt-1.5 text-sm text-gray-700">
          Provide government identification credentials corresponding to your country.
        </p>

        {region === "NG" ? (
          <div
            role="note"
            aria-label="Sandbox verification notice"
            className="mt-5 rounded-[20px] border border-white/10 bg-[#0F172A] p-4 text-white shadow-[0_10px_28px_rgba(15,23,42,0.16)]"
          >
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-500/20 text-brand-300"
              >
                <FlaskConical className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-white">Sandbox Mode</p>
                  <span className="rounded-full bg-brand-500/20 px-2.5 py-0.5 text-[11px] font-medium text-brand-200">
                    Dojah Test Env
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-white/85">
                  Identity verification runs in sandbox mode. Real BVN/NIN numbers will be
                  rejected — select a sandbox value below to verify.
                </p>

                <div className="mt-3 flex flex-wrap gap-2">
                  {SANDBOX_TEST_CREDENTIALS.map((cred) => {
                    const isApplied =
                      nigeriaMethod === cred.method && idValue.trim() === cred.value;
                    return (
                      <button
                        key={cred.method}
                        type="button"
                        onClick={() => {
                          setNigeriaMethod(cred.method);
                          setIdValue(cred.value);
                          setFieldError(undefined);
                          setSubmitError(null);
                        }}
                        className={cn(
                          "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-brand-400",
                          isApplied
                            ? "border-brand-400 bg-brand-500/20 text-white"
                            : "border-white/15 bg-white/10 text-white/90 hover:border-brand-400/60 hover:bg-white/15"
                        )}
                      >
                        <span className="font-semibold text-brand-300">{cred.method}</span>
                        <span className="tabular-money font-mono text-white">{cred.value}</span>
                        <span className="inline-flex items-center gap-1 font-medium text-brand-200">
                          {isApplied ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-brand-300" aria-hidden="true" />
                              Applied
                            </>
                          ) : (
                            "Use"
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
          {submitError ? (
            <ErrorBanner title="Identity verification failed" message={submitError} />
          ) : null}

          {/* Two-card region radio selector */}
          <div
            role="radiogroup"
            aria-label="Verification region"
            className="grid grid-cols-1 gap-3 sm:grid-cols-2"
          >
            <button
              type="button"
              role="radio"
              aria-checked={region === "NG"}
              onClick={() => {
                setSelectedRegion("NG");
                setIdValue("");
                setFieldError(undefined);
                setSubmitError(null);
              }}
              className={cn(
                "flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-brand-600",
                region === "NG"
                  ? "border-black bg-white"
                  : "border-gray-150 bg-white hover:border-gray-300"
              )}
            >
              <div>
                <p className="text-sm font-medium text-black">Nigeria Identity</p>
                <p className="text-xs text-gray-700">BVN + NIN</p>
              </div>
              <span
                aria-hidden="true"
                className={cn(
                  "flex h-5 w-5 items-center justify-center rounded-full border",
                  region === "NG" ? "border-black" : "border-gray-200"
                )}
              >
                {region === "NG" ? <span className="h-2.5 w-2.5 rounded-full bg-black" /> : null}
              </span>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={region === "INTL"}
              onClick={() => {
                setSelectedRegion("INTL");
                setIdValue("");
                setFieldError(undefined);
                setSubmitError(null);
              }}
              className={cn(
                "flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-brand-600",
                region === "INTL"
                  ? "border-black bg-white"
                  : "border-gray-150 bg-white hover:border-gray-300"
              )}
            >
              <div>
                <p className="text-sm font-medium text-black">International ID</p>
                <p className="text-xs text-gray-700">Passport / Driver&apos;s License</p>
              </div>
              <span
                aria-hidden="true"
                className={cn(
                  "flex h-5 w-5 items-center justify-center rounded-full border",
                  region === "INTL" ? "border-black" : "border-gray-200"
                )}
              >
                {region === "INTL" ? <span className="h-2.5 w-2.5 rounded-full bg-black" /> : null}
              </span>
            </button>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-medium text-gray-800">
              Select Identity Verification Method <span className="text-danger-text">*</span>
            </p>

            {region === "NG" ? (
              <SegmentedTabs
                options={NIGERIA_TABS}
                value={nigeriaMethod}
                onChange={(next) => {
                  setNigeriaMethod(next);
                  setIdValue("");
                  setFieldError(undefined);
                  setSubmitError(null);
                }}
                ariaLabel="Nigeria verification method"
              />
            ) : (
              <SegmentedTabs
                options={INTL_TABS}
                value={intlMethod}
                onChange={(next) => {
                  setIntlMethod(next);
                  setIdValue("");
                  setUploadedFileName(null);
                  setFieldError(undefined);
                  setSubmitError(null);
                }}
                ariaLabel="International verification method"
              />
            )}
          </div>

          <div>
            <Label htmlFor="kyc-id-number">
              {region === "NG"
                ? nigeriaMethod === "BVN"
                  ? "11-Digit BVN"
                  : "11-Digit NIN"
                : intlMethod === "PASSPORT"
                  ? "Passport Number"
                  : "Driver's License Number"}
            </Label>
            <Input
              id="kyc-id-number"
              inputMode={region === "NG" ? "numeric" : "text"}
              placeholder={
                region === "NG"
                  ? nigeriaMethod === "BVN"
                    ? "e.g., 22222222222"
                    : "e.g., 70123456789"
                  : "e.g., A09123456"
              }
              value={idValue}
              onChange={(e) => {
                setIdValue(e.target.value);
                setFieldError(undefined);
              }}
              aria-invalid={Boolean(fieldError) || undefined}
              aria-describedby={fieldError ? "kyc-id-error" : "kyc-id-helper"}
              className="tabular-money mt-1.5"
            />
            <FormFieldError id="kyc-id-error" message={fieldError} />

            {region === "NG" ? (
              <p id="kyc-id-helper" className="mt-2 text-xs leading-relaxed text-gray-700">
                {nigeriaMethod === "BVN"
                  ? "Dial *565*0# on your registered mobile number to check your BVN."
                  : "Dial *346# on your registered mobile number to retrieve your NIN."}{" "}
                Your identifier is strictly encrypted and transmitted via secure TLS to the approved
                verification provider. It is never logged in plaintext.
              </p>
            ) : (
              <div className="mt-3">
                <label
                  htmlFor="intl-doc-upload"
                  className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 bg-surface-subtle px-4 py-6 text-center transition-colors hover:border-brand-500"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-gray-700 shadow-xs">
                    <UploadCloud className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="mt-2 text-xs font-medium text-black">
                    {uploadedFileName ? (
                      <>Attached: {uploadedFileName}</>
                    ) : (
                      <>
                        <span className="font-semibold text-brand-700">Click to upload</span> or
                        drag and drop
                      </>
                    )}
                  </span>
                  <span className="mt-0.5 text-[11px] text-gray-700">PNG, JPG (up to 2MB)</span>
                  <input
                    id="intl-doc-upload"
                    type="file"
                    accept="image/png,image/jpeg"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setUploadedFileName(file.name);
                      }
                    }}
                  />
                </label>
              </div>
            )}
          </div>

          <div className="pt-2">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={verifyIdentity.isPending}
              className="w-full"
            >
              {region === "NG"
                ? nigeriaMethod === "BVN"
                  ? "Verify BVN"
                  : "Verify NIN"
                : "Submit for verification"}
            </Button>
          </div>
        </form>
      </div>
    </KycWizardShell>
  );
}
