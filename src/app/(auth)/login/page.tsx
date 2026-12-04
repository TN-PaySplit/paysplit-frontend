"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { ErrorBanner } from "@/components/shared/state-primitives";
import { Button } from "@/components/ui/button";
import { FormFieldError, Input, Label, PasswordInput } from "@/components/ui/input";
import { AuthCardShell } from "@/features/auth/components/auth-card-shell";
import { useLogin } from "@/features/auth/hooks";
import { loginSchema, type LoginFormValues } from "@/features/auth/schemas";
import { ApiError } from "@/lib/api/problem-detail";

export default function CustomerLoginPage() {
  const router = useRouter();
  const loginMutation = useLogin();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", rememberMe: false },
  });

  const onSubmit = async (values: LoginFormValues) => {
    try {
      await loginMutation.mutateAsync(values);
      router.push("/dashboard");
    } catch (err) {
      if (err instanceof ApiError && err.code === "EMAIL_NOT_VERIFIED") {
        router.push(`/verify-email?email=${encodeURIComponent(values.email.trim())}`);
      }
    }
  };

  const apiError = loginMutation.error instanceof ApiError ? loginMutation.error : null;

  return (
    <AuthCardShell
      title="Welcome back!"
      subtitle="Please enter your details, to log in to your account"
      footer={
        <>
          Don&apos;t have an account?{" "}
          <Link
            href="/register"
            className="font-semibold text-brand-700 underline underline-offset-4 hover:text-brand-800"
          >
            Create One
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {apiError && apiError.code !== "EMAIL_NOT_VERIFIED" ? (
          <ErrorBanner title="Sign in failed" message={apiError.message} />
        ) : null}

        <div>
          <Label htmlFor="login-email">Email</Label>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="Enter your email"
            className="mt-1.5"
            aria-invalid={Boolean(errors.email) || undefined}
            aria-describedby={errors.email ? "login-email-error" : undefined}
            {...register("email")}
          />
          <FormFieldError id="login-email-error" message={errors.email?.message} />
        </div>

        <div>
          <Label htmlFor="login-password">Password</Label>
          <div className="mt-1.5">
            <PasswordInput
              id="login-password"
              autoComplete="current-password"
              placeholder="******"
              aria-invalid={Boolean(errors.password) || undefined}
              aria-describedby={errors.password ? "login-password-error" : undefined}
              {...register("password")}
            />
          </div>
          <FormFieldError id="login-password-error" message={errors.password?.message} />
        </div>

        <div className="flex items-center justify-between pt-1">
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-gray-850">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-gray-300 text-brand-700 focus:ring-brand-600"
              {...register("rememberMe")}
            />
            <span>Remember for 30 days</span>
          </label>
          <Link
            href="/forgot-password"
            className="text-sm font-medium text-brand-700 hover:underline"
          >
            Forgot password
          </Link>
        </div>

        <div className="-mx-6 border-t border-gray-100 px-6 pt-5 sm:-mx-8 sm:px-8">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={loginMutation.isPending}
            className="w-full"
          >
            Confirm
          </Button>
        </div>
      </form>
    </AuthCardShell>
  );
}
