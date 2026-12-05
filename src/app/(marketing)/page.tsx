import type { Metadata } from "next";
import { LandingHero } from "@/features/marketing/components/landing-hero";

export const metadata: Metadata = {
  title: {
    absolute: "PaySplit — Automated Salary Distribution",
  },
  description:
    "Set deterministic salary split rules once and automatically route every confirmed paycheck into purpose-based Wallets and saved Beneficiaries.",
};

export default function MarketingLandingPage() {
  return <LandingHero />;
}
