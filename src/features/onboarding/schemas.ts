import { z } from "zod";
import { parseNairaInputToKobo } from "@/lib/money";

export interface CountryOption {
  code: string;
  name: string;
  dialCode: string;
  currencyCode: string;
  timezone: string;
}

export const COUNTRY_OPTIONS: readonly CountryOption[] = [
  {
    code: "NG",
    name: "Nigeria",
    dialCode: "+234",
    currencyCode: "NGN",
    timezone: "Africa/Lagos",
  },
  {
    code: "GB",
    name: "United Kingdom",
    dialCode: "+44",
    currencyCode: "GBP",
    timezone: "Europe/London",
  },
  {
    code: "US",
    name: "United States",
    dialCode: "+1",
    currencyCode: "USD",
    timezone: "America/New_York",
  },
  {
    code: "GH",
    name: "Ghana",
    dialCode: "+233",
    currencyCode: "GHS",
    timezone: "Africa/Accra",
  },
  {
    code: "KE",
    name: "Kenya",
    dialCode: "+254",
    currencyCode: "KES",
    timezone: "Africa/Nairobi",
  },
] as const;

export function findCountryOption(code?: string | null): CountryOption {
  const normalized = code?.trim().toUpperCase();
  return COUNTRY_OPTIONS.find((item) => item.code === normalized) ?? COUNTRY_OPTIONS[0]!;
}

export function normalizePhoneWithDialCode(dialCode: string, localPhone: string): string {
  const cleanDial = dialCode.trim().startsWith("+") ? dialCode.trim() : `+${dialCode.trim()}`;
  const digits = localPhone.replace(/[^\d]/g, "");
  const trimmedLocal = digits.startsWith("0") && digits.length > 9 ? digits.slice(1) : digits;
  return `${cleanDial}${trimmedLocal}`;
}

export const profileBasicsSchema = z.object({
  countryCode: z.string().min(2, "Select your operating country"),
  dialCode: z.string().min(2, "Select a dialing code"),
  localPhone: z
    .string()
    .trim()
    .refine(
      (val) => {
        const digits = val.replace(/[^\d]/g, "");
        return digits.length >= 7 && digits.length <= 15;
      },
      { message: "Enter a valid mobile phone number" }
    ),
});

export type ProfileBasicsFormValues = z.infer<typeof profileBasicsSchema>;

export const nigeriaIdentitySchema = z.object({
  idType: z.enum(["BVN", "NIN"]),
  idValue: z
    .string()
    .trim()
    .regex(/^\d{11}$/, "Enter an 11-digit BVN or NIN"),
});

export type NigeriaIdentityFormValues = z.infer<typeof nigeriaIdentitySchema>;

export const internationalIdentitySchema = z.object({
  idType: z.enum(["PASSPORT", "DRIVERS_LICENSE"]),
  idValue: z
    .string()
    .trim()
    .min(5, "Enter at least 5 characters for your document number")
    .max(64, "Document number is too long"),
});

export type InternationalIdentityFormValues = z.infer<typeof internationalIdentitySchema>;

export const salaryScheduleSchema = z.object({
  employerName: z
    .string()
    .trim()
    .min(2, "Employer name is required")
    .max(150, "Employer name is too long"),
  expectedSalaryNaira: z
    .string()
    .trim()
    .refine(
      (val) => {
        const kobo = parseNairaInputToKobo(val);
        return kobo !== null && kobo >= 100;
      },
      { message: "Enter a valid monthly salary of at least ₦1.00" }
    ),
  expectedSalaryDay: z
    .number()
    .int("Choose a payday between day 1 and day 31")
    .min(1, "Payday must be between 1 and 31")
    .max(31, "Payday must be between 1 and 31"),
});

export type SalaryScheduleFormValues = z.infer<typeof salaryScheduleSchema>;
