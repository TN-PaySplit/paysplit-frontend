import type { Metadata } from "next";
import { ResetPasswordView } from "@/features/auth/components/password-recovery-views";

export const metadata: Metadata = {
  title: "Reset Password",
  description: "Set a new password for your PaySplit customer account.",
};

export default function CustomerResetPasswordPage() {
  return <ResetPasswordView portal="customer" />;
}
