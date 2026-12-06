"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { ErrorBanner } from "@/components/shared/state-primitives";
import { Button } from "@/components/ui/button";
import { FormFieldError, Input, Label, PasswordInput } from "@/components/ui/input";
import { AuthCardShell } from "@/features/auth/components/auth-card-shell";
import { useRegister } from "@/features/auth/hooks";
import { registerSchema, type RegisterFormValues } from "@/features/auth/schemas";
import { getErrorMessage, toast } from "@/lib/toast";

export default function CustomerRegisterPage() {
  const router = useRouter();
  const registerMutation = useRegister();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setSubmitError(null);
    try {
      await registerMutation.mutateAsync(values);
      toast.success({
        title: "Account created",
        description: "We sent a 6-digit verification code to your email.",
      });
      router.push(`/verify-email?email=${encodeURIComponent(values.email.trim())}`);
    } catch (err) {
      const message = getErrorMessage(err, "Unable to create your account.");
      setSubmitError(message);
      toast.error({
        title: "Registration failed",
        description: message,
      });
    }
  };

  return (
    <AuthCardShell
      title="Create an account"
      subtitle="Enter your details to create your PaySplit account"
      footer={
        <>
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-brand-700 underline underline-offset-4 hover:text-brand-800"
          >
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {submitError ? <ErrorBanner title="Registration failed" message={submitError} /> : null}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="register-first-name">First Name</Label>
            <Input
              id="register-first-name"
              autoComplete="given-name"
              placeholder="Enter first name"
              className="mt-1.5"
              aria-invalid={Boolean(errors.firstName) || undefined}
              aria-describedby={errors.firstName ? "register-first-name-error" : undefined}
              {...register("firstName")}
            />
            <FormFieldError id="register-first-name-error" message={errors.firstName?.message} />
          </div>

          <div>
            <Label htmlFor="register-last-name">Last Name</Label>
            <Input
              id="register-last-name"
              autoComplete="family-name"
              placeholder="Enter last name"
              className="mt-1.5"
              aria-invalid={Boolean(errors.lastName) || undefined}
              aria-describedby={errors.lastName ? "register-last-name-error" : undefined}
              {...register("lastName")}
            />
            <FormFieldError id="register-last-name-error" message={errors.lastName?.message} />
          </div>
        </div>

        <div>
          <Label htmlFor="register-email">Email</Label>
          <Input
            id="register-email"
            type="email"
            autoComplete="email"
            placeholder="Enter your email"
            className="mt-1.5"
            aria-invalid={Boolean(errors.email) || undefined}
            aria-describedby={errors.email ? "register-email-error" : undefined}
            {...register("email")}
          />
          <FormFieldError id="register-email-error" message={errors.email?.message} />
        </div>

        <div>
          <Label htmlFor="register-password">Password</Label>
          <div className="mt-1.5">
            <PasswordInput
              id="register-password"
              autoComplete="new-password"
              placeholder="Create a strong password"
              aria-invalid={Boolean(errors.password) || undefined}
              aria-describedby={
                errors.password ? "register-password-hint register-password-error" : "register-password-hint"
              }
              {...register("password")}
            />
          </div>
          <p id="register-password-hint" className="mt-1 text-xs text-gray-700">
            At least 8 characters with uppercase, lowercase, and a number.
          </p>
          <FormFieldError id="register-password-error" message={errors.password?.message} />
        </div>

        <div>
          <Label htmlFor="register-confirm-password">Confirm Password</Label>
          <div className="mt-1.5">
            <PasswordInput
              id="register-confirm-password"
              autoComplete="new-password"
              placeholder="Re-enter your password"
              aria-invalid={Boolean(errors.confirmPassword) || undefined}
              aria-describedby={
                errors.confirmPassword ? "register-confirm-password-error" : undefined
              }
              {...register("confirmPassword")}
            />
          </div>
          <FormFieldError
            id="register-confirm-password-error"
            message={errors.confirmPassword?.message}
          />
        </div>

        <div className="-mx-6 border-t border-gray-100 px-6 pt-5 sm:-mx-8 sm:px-8">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={registerMutation.isPending}
            className="w-full"
          >
            Confirm
          </Button>
        </div>
      </form>
    </AuthCardShell>
  );
}
