import fs from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const BACKEND_LOG_PATH = process.env.PAYSPLIT_BACKEND_LOG_PATH;
const SCREENSHOT_DIR =
  "/Users/macbookpro/.gemini/antigravity/brain/e61f0db8-7e23-45ee-98d6-eba5485bdf3b/scratch/playwright-onboarding";

async function waitForDevOtpForEmail(email: string, logPath: string): Promise<string> {
  const escaped = email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`DEV_EMAIL_DISPATCH to=${escaped} .*devOtp=(\\d{6})`, "g");
  for (let i = 0; i < 20; i++) {
    if (fs.existsSync(logPath)) {
      const matches = [...fs.readFileSync(logPath, "utf8").matchAll(pattern)];
      const latest = matches.at(-1);
      if (latest?.[1]) {
        return latest[1];
      }
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for DEV_EMAIL_DISPATCH OTP for ${email}`);
}

async function expectNoSeriousA11yViolations(page: Page, label: string) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  const serious = results.violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical"
  );
  expect(serious, `A11y violations on ${label}`).toEqual([]);
}

test("customer completes profile, Nigeria KYC, liveness, salary account and schedule end-to-end", async ({
  page,
}) => {
  test.skip(!BACKEND_LOG_PATH, "Set PAYSPLIT_BACKEND_LOG_PATH to run live onboarding E2E");
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

  const email = `e2e.kyc.${Date.now()}@paysplit.ng`;
  const password = "Password123";

  // Register + verify email
  await page.goto("/register");
  await page.getByLabel("First Name").fill("Paul");
  await page.getByLabel("Last Name").fill("Adeyemi");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm Password").fill(password);
  await page.getByRole("button", { name: "Confirm" }).click();
  await page.waitForURL(/\/verify-email/);

  const otp = await waitForDevOtpForEmail(email, BACKEND_LOG_PATH!);
  for (let i = 0; i < 6; i++) {
    await page.getByLabel(`Digit ${i + 1} of 6`).fill(otp[i]!);
  }
  await page.getByRole("button", { name: "Verify email" }).click();
  await expect(page.getByRole("heading", { name: "Welcome to PaySplit, Paul" })).toBeVisible();
  await page.getByRole("link", { name: "Continue to KYC" }).click();

  // Step 1 — Profile Basics
  await page.waitForURL("/onboarding/profile");
  await expect(page.getByRole("heading", { name: "Profile Basics" })).toBeVisible();
  await page.getByLabel("Country", { exact: true }).selectOption("NG");
  await page.getByLabel("Mobile Phone Number").fill("803 456 7890");
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "01-profile-basics.png") });
  await expectNoSeriousA11yViolations(page, "/onboarding/profile");
  await page.getByRole("button", { name: "Continue" }).click();

  // Step 2 — Identity Verification
  await page.waitForURL("/onboarding/kyc");
  await expect(page.getByRole("heading", { name: "Select Verification Region" })).toBeVisible();
  await page.getByRole("radio", { name: /International ID/ }).click();
  await expect(page.getByRole("tab", { name: "Passport" })).toBeVisible();
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "03-kyc-international.png") });
  await page.getByRole("radio", { name: /Nigeria Identity/ }).click();
  await expect(page.getByRole("tab", { name: "Bank Verification Number (BVN)" })).toBeVisible();
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "02-kyc-nigeria.png") });
  await expectNoSeriousA11yViolations(page, "/onboarding/kyc");

  // Rejected BVN first
  await page.getByLabel("11-Digit BVN").fill("00000000000");
  await page.getByRole("button", { name: "Verify BVN" }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "did not match a valid record" })
  ).toBeVisible();

  // Valid BVN
  await page.getByLabel("11-Digit BVN").fill("22234918239");
  await page.getByRole("button", { name: "Verify BVN" }).click();

  // Step 3 — Liveness
  await page.waitForURL("/onboarding/liveness");
  await expect(
    page.getByRole("heading", { name: "Biometric Liveness Verification" })
  ).toBeVisible();
  await expect(page.getByText("Position your face inside the oval")).toBeVisible();
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "04-liveness.png") });
  await expectNoSeriousA11yViolations(page, "/onboarding/liveness");
  await page.getByRole("button", { name: "Take shot" }).click();

  const approvedDialog = page.getByRole("dialog", { name: "Identity Approved" });
  await expect(approvedDialog).toBeVisible();
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "05-identity-approved-modal.png") });
  await approvedDialog.getByRole("link", { name: "Continue to Setup Checklist" }).click();

  // Salary schedule modal on dashboard
  await page.waitForURL(/\/dashboard\?setup=salary/);
  const salaryDialog = page.getByRole("dialog", { name: "Configure your Salary Partitions" });
  await expect(salaryDialog).toBeVisible();
  await salaryDialog.getByLabel("Employer").fill("Talent Nation");
  await salaryDialog.getByLabel("Monthly Salary Amount (₦)").fill("850000");
  await salaryDialog.getByLabel("Expected Payday Day of Month").selectOption("28");
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "06-salary-setup-modal.png") });
  await salaryDialog.getByRole("button", { name: "Save & Continue" }).click();
  await expect(salaryDialog).toHaveCount(0);

  // Dashboard salary account card
  await page.waitForURL("/dashboard");
  await expect(
    page.getByRole("heading", { name: "Dedicated Salary Collection Account" })
  ).toBeVisible();
  await expect(page.getByText("Wema Bank")).toBeVisible();
  await expect(page.getByText("PaySplit / Paul Adeyemi")).toBeVisible();
  await expect(page.getByText("Talent Nation")).toBeVisible();
  await expect(page.getByText("₦850,000.00")).toBeVisible();
  await expect(page.getByRole("button", { name: "Copy salary account number" })).toBeVisible();
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, "07-dashboard-salary-account.png"),
    fullPage: true,
  });
  await expectNoSeriousA11yViolations(page, "/dashboard");
});
