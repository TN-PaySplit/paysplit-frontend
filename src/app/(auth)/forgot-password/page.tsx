import type { Metadata } from "next";
import { ForgotPasswordView } from "@/features/auth/components/password-recovery-views";

export const metadata: Metadata = {
  title: "Forgot Password",
  description: "Request a password reset link for your PaySplit customer account.",
};

export default function CustomerForgotPasswordPage() {
  return <ForgotPasswordView portal="customer" />;
}
