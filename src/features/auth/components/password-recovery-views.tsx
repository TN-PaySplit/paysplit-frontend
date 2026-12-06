"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { ErrorBanner, LoadingSkeleton } from "@/components/shared/state-primitives";
import { Button } from "@/components/ui/button";
import { FormFieldError, Input, Label, PasswordInput } from "@/components/ui/input";
import { AuthCardShell } from "@/features/auth/components/auth-card-shell";
import { OtpCodeInput } from "@/features/auth/components/otp-code-input";
import { useForgotPassword, useResetPassword } from "@/features/auth/hooks";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  type ForgotPasswordFormValues,
  type ResetPasswordFormValues,
} from "@/features/auth/schemas";
import { getErrorMessage, toast } from "@/lib/toast";

export function ForgotPasswordView({ portal }: { portal: "customer" | "admin" }) {
  const router = useRouter();
  const mutation = useForgotPassword(portal);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const loginHref = portal === "admin" ? "/admin/login" : "/login";
  const resetHref = portal === "admin" ? "/admin/reset-password" : "/reset-password";

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    setSubmitError(null);
    try {
      await mutation.mutateAsync(values);
      toast.success({
        title: "Reset code sent",
        description: "Check your email for a 6-digit password reset code.",
      });
      router.push(`${resetHref}?email=${encodeURIComponent(values.email.trim())}`);
    } catch (err) {
      const message = getErrorMessage(err, "Unable to send password reset code.");
      setSubmitError(message);
      toast.error({
        title: "Request failed",
        description: message,
      });
    }
  };

  return (
    <AuthCardShell
      title="Forgot password?"
      subtitle="Enter your email address and we will send you a 6-digit reset code"
      minimalLayout={portal === "admin"}
      footer={
        <Link href={loginHref} className="font-semibold text-brand-700 hover:underline">
          Back to sign in
        </Link>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {submitError ? <ErrorBanner title="Request failed" message={submitError} /> : null}

        <div>
          <Label htmlFor="forgot-email">Email</Label>
          <Input
            id="forgot-email"
            type="email"
            autoComplete="email"
            placeholder="Enter your email"
            className="mt-1.5"
            aria-invalid={Boolean(errors.email) || undefined}
            aria-describedby={errors.email ? "forgot-email-error" : undefined}
            {...register("email")}
          />
          <FormFieldError id="forgot-email-error" message={errors.email?.message} />
        </div>

        <div
          className={
            portal === "customer"
              ? "-mx-6 border-t border-gray-100 px-6 pt-5 sm:-mx-8 sm:px-8"
              : "pt-1"
          }
        >
          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={mutation.isPending}
            className="w-full"
          >
            Send reset code
          </Button>
        </div>
      </form>
    </AuthCardShell>
  );
}

function ResetPasswordInner({ portal }: { portal: "customer" | "admin" }) {
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email") ?? "";
  const mutation = useResetPassword(portal);
  const [completedMessage, setCompletedMessage] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const loginHref = portal === "admin" ? "/admin/login" : "/login";

  const {
    register,
    setValue,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      email: initialEmail,
      code: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const codeValue = useWatch({ control, name: "code" });

  const onSubmit = async (values: ResetPasswordFormValues) => {
    setSubmitError(null);
    try {
      const res = await mutation.mutateAsync(values);
      const message = res.message ?? "Password reset successful.";
      toast.success({ title: "Password updated", description: message });
      setCompletedMessage(message);
    } catch (err) {
      const message = getErrorMessage(err, "Unable to reset password.");
      setSubmitError(message);
      toast.error({
        title: "Reset failed",
        description: message,
      });
    }
  };

  if (completedMessage) {
    return (
      <AuthCardShell
        title="Password updated"
        subtitle={completedMessage}
        minimalLayout={portal === "admin"}
      >
        <Button variant="primary" size="lg" asChild className="w-full">
          <Link href={loginHref}>Continue to sign in</Link>
        </Button>
      </AuthCardShell>
    );
  }

  return (
    <AuthCardShell
      title="Reset your password"
      subtitle="Enter the 6-digit code sent to your email and choose a new password"
      minimalLayout={portal === "admin"}
      footer={
        <Link href={loginHref} className="font-semibold text-brand-700 hover:underline">
          Back to sign in
        </Link>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {submitError ? <ErrorBanner title="Reset failed" message={submitError} /> : null}

        <div>
          <Label htmlFor="reset-email">Email</Label>
          <Input
            id="reset-email"
            type="email"
            autoComplete="email"
            placeholder="Enter your email"
            className="mt-1.5"
            aria-invalid={Boolean(errors.email) || undefined}
            aria-describedby={errors.email ? "reset-email-error" : undefined}
            {...register("email")}
          />
          <FormFieldError id="reset-email-error" message={errors.email?.message} />
        </div>

        <div>
          <Label className="mb-2 text-center">6-Digit Reset Code</Label>
          <OtpCodeInput
            value={codeValue}
            onChange={(val) => setValue("code", val, { shouldValidate: true })}
            hasError={Boolean(errors.code)}
            describedBy={errors.code ? "reset-code-error" : undefined}
          />
          <FormFieldError
            id="reset-code-error"
            message={errors.code?.message}
            className="text-center"
          />
        </div>

        <div>
          <Label htmlFor="reset-new-password">New Password</Label>
          <div className="mt-1.5">
            <PasswordInput
              id="reset-new-password"
              autoComplete="new-password"
              placeholder="Enter new password"
              aria-invalid={Boolean(errors.newPassword) || undefined}
              aria-describedby={errors.newPassword ? "reset-new-password-error" : undefined}
              {...register("newPassword")}
            />
          </div>
          <FormFieldError id="reset-new-password-error" message={errors.newPassword?.message} />
        </div>

        <div>
          <Label htmlFor="reset-confirm-password">Confirm New Password</Label>
          <div className="mt-1.5">
            <PasswordInput
              id="reset-confirm-password"
              autoComplete="new-password"
              placeholder="Re-enter new password"
              aria-invalid={Boolean(errors.confirmPassword) || undefined}
              aria-describedby={
                errors.confirmPassword ? "reset-confirm-password-error" : undefined
              }
              {...register("confirmPassword")}
            />
          </div>
          <FormFieldError
            id="reset-confirm-password-error"
            message={errors.confirmPassword?.message}
          />
        </div>

        <div
          className={
            portal === "customer"
              ? "-mx-6 border-t border-gray-100 px-6 pt-5 sm:-mx-8 sm:px-8"
              : "pt-1"
          }
        >
          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={mutation.isPending}
            className="w-full"
          >
            Reset password
          </Button>
        </div>
      </form>
    </AuthCardShell>
  );
}

export function ResetPasswordView({ portal }: { portal: "customer" | "admin" }) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-md px-4 py-16">
          <LoadingSkeleton rows={4} label="Loading password reset" />
        </main>
      }
    >
      <ResetPasswordInner portal={portal} />
    </Suspense>
  );
}
