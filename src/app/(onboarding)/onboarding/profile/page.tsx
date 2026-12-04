"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { ErrorBanner, LoadingSkeleton } from "@/components/shared/state-primitives";
import { Button } from "@/components/ui/button";
import { FormFieldError, Input, Label } from "@/components/ui/input";
import { useCurrentUser } from "@/features/auth/hooks";
import { KycWizardShell } from "@/features/onboarding/components/kyc-wizard-shell";
import { useUpdateProfile } from "@/features/onboarding/hooks";
import {
  COUNTRY_OPTIONS,
  findCountryOption,
  normalizePhoneWithDialCode,
  profileBasicsSchema,
  type ProfileBasicsFormValues,
} from "@/features/onboarding/schemas";
import { ApiError } from "@/lib/api/problem-detail";

export default function OnboardingProfilePage() {
  const router = useRouter();
  const { data: user, isLoading, error } = useCurrentUser();
  const updateProfile = useUpdateProfile();

  const {
    register,
    control,
    setValue,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileBasicsFormValues>({
    resolver: zodResolver(profileBasicsSchema),
    defaultValues: {
      countryCode: "NG",
      dialCode: "+234",
      localPhone: "",
    },
  });

  const selectedCountryCode = useWatch({ control, name: "countryCode" });

  useEffect(() => {
    if (error instanceof ApiError && error.status === 401) {
      router.replace("/login");
    }
  }, [error, router]);

  useEffect(() => {
    if (!user) {
      return;
    }
    const country = findCountryOption(user.countryCode ?? "NG");
    const rawPhone = user.phoneNumber ?? "";
    const strippedLocal = rawPhone.startsWith(country.dialCode)
      ? rawPhone.slice(country.dialCode.length)
      : rawPhone.replace(/^\+/, "");
    reset({
      countryCode: country.code,
      dialCode: country.dialCode,
      localPhone: strippedLocal,
    });
  }, [reset, user]);

  const onCountryChange = (nextCode: string) => {
    const country = findCountryOption(nextCode);
    setValue("countryCode", country.code, { shouldValidate: true });
    setValue("dialCode", country.dialCode, { shouldValidate: true });
  };

  const onSubmit = async (values: ProfileBasicsFormValues) => {
    const country = findCountryOption(values.countryCode);
    const fullPhone = normalizePhoneWithDialCode(values.dialCode, values.localPhone);
    try {
      await updateProfile.mutateAsync({
        countryCode: country.code,
        phoneNumber: fullPhone,
        currencyCode: country.currencyCode,
        timezone: country.timezone,
      });
      router.push("/onboarding/kyc");
    } catch {
      // Error surfaced via updateProfile.error
    }
  };

  if (isLoading || (error instanceof ApiError && error.status === 401)) {
    return (
      <KycWizardShell currentStep="profile" userName="Loading...">
        <LoadingSkeleton rows={4} label="Loading profile basics" />
      </KycWizardShell>
    );
  }

  const apiError = updateProfile.error instanceof ApiError ? updateProfile.error : null;

  return (
    <KycWizardShell currentStep="profile" userName={user?.firstName ?? "Account"}>
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-black">Profile Basics</h2>
        <p className="mt-1.5 text-sm text-gray-700">
          Select your operating region and default currency for salary processing.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-7 space-y-5">
          {apiError ? <ErrorBanner title="Could not save profile" message={apiError.message} /> : null}

          <div>
            <Label htmlFor="profile-country">Country</Label>
            <select
              id="profile-country"
              value={selectedCountryCode}
              onChange={(e) => onCountryChange(e.target.value)}
              className="mt-1.5 flex h-11 w-full rounded-[10px] border border-input-border bg-white px-3.5 text-sm text-black transition-colors focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
            >
              {COUNTRY_OPTIONS.map((country) => (
                <option key={country.code} value={country.code}>
                  {country.name}
                </option>
              ))}
            </select>
            <FormFieldError id="profile-country-error" message={errors.countryCode?.message} />
          </div>

          <div>
            <Label htmlFor="profile-phone">Mobile Phone Number</Label>
            <div className="mt-1.5 flex overflow-hidden rounded-[10px] border border-input-border bg-white focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-100">
              <label htmlFor="profile-dial-code" className="sr-only">
                Country dialing code
              </label>
              <select
                id="profile-dial-code"
                className="border-r border-input-border bg-white px-3 text-sm font-medium text-gray-800 focus:outline-none"
                {...register("dialCode")}
              >
                {COUNTRY_OPTIONS.map((country) => (
                  <option key={country.code} value={country.dialCode}>
                    {country.dialCode}
                  </option>
                ))}
              </select>
              <Input
                id="profile-phone"
                type="tel"
                autoComplete="tel-national"
                placeholder="803 456 7890"
                className="h-11 rounded-none border-0 focus:ring-0"
                aria-invalid={Boolean(errors.localPhone) || undefined}
                aria-describedby={errors.localPhone ? "profile-phone-error" : undefined}
                {...register("localPhone")}
              />
            </div>
            <FormFieldError id="profile-phone-error" message={errors.localPhone?.message} />
          </div>

          <div className="pt-4">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={updateProfile.isPending}
              className="w-full"
            >
              Continue
            </Button>
          </div>
        </form>
      </div>
    </KycWizardShell>
  );
}
