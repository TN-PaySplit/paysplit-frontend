import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const BACKEND_LOG_PATH = process.env.PAYSPLIT_BACKEND_LOG_PATH;
const BACKEND_URL = process.env.BACKEND_API_URL ?? "http://localhost:8080";
const PAYSTACK_WEBHOOK_SECRET =
  process.env.PAYSPLIT_PAYSTACK_WEBHOOK_SECRET || "local-paystack-webhook-secret";
const SCREENSHOT_DIR =
  "/Users/macbookpro/.gemini/antigravity/brain/1d46c52d-204d-4a6b-a621-f67d49833dfa/scratch/playwright-splits";

async function waitForDevOtpForEmail(email: string, logPath: string): Promise<string> {
  const escaped = email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`DEV_EMAIL_DISPATCH to=${escaped} .*devOtp=(\\d{6})`, "g");
  for (let i = 0; i < 24; i++) {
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

async function sendSignedPaystackChargeSuccess(
  accountNumber: string,
  amountMinor: number,
  reference: string
) {
  const payload = JSON.stringify({
    event: "charge.success",
    data: {
      id: Math.floor(Math.random() * 1_000_000) + 1000,
      reference,
      amount: amountMinor,
      currency: "NGN",
      paid_at: new Date().toISOString(),
      metadata: {
        receiver_account_number: accountNumber,
        sender_name: "Talent Nation Payroll",
      },
    },
  });
  const signature = crypto
    .createHmac("sha512", PAYSTACK_WEBHOOK_SECRET)
    .update(payload)
    .digest("hex");

  const res = await fetch(`${BACKEND_URL}/api/v1/webhooks/paystack`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-paystack-signature": signature,
    },
    body: payload,
  });
  expect(res.status, `Webhook ${reference} status`).toBe(200);
}

test("customer configures split rules, receives automatic Paystack split, pauses/resumes, and executes manual Run Now", async ({
  page,
}) => {
  test.skip(!BACKEND_LOG_PATH, "Set PAYSPLIT_BACKEND_LOG_PATH to run live splits E2E");
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

  const email = `e2e.splits.${Date.now()}@paysplit.ng`;
  const password = "Password123";

  // 1. Register + OTP + Profile + BVN + Liveness + Salary Setup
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
  await page.getByRole("link", { name: "Continue to KYC" }).click();

  await page.waitForURL("/onboarding/profile");
  await page.getByLabel("Country", { exact: true }).selectOption("NG");
  await page.getByLabel("Mobile Phone Number").fill("803 456 7890");
  await page.getByRole("button", { name: "Continue" }).click();

  await page.waitForURL("/onboarding/kyc");
  await page.getByLabel("11-Digit BVN").fill("22234918239");
  await page.getByRole("button", { name: "Verify BVN" }).click();

  await page.waitForURL("/onboarding/liveness");
  await page.getByRole("button", { name: "Take shot" }).click();
  const approvedDialog = page.getByRole("dialog", { name: "Identity Approved" });
  await expect(approvedDialog).toBeVisible();
  await approvedDialog.getByRole("link", { name: "Continue to Setup Checklist" }).click();

  await page.waitForURL(/\/dashboard\?setup=salary/);
  const salaryDialog = page.getByRole("dialog", { name: "Configure your Salary Partitions" });
  await expect(salaryDialog).toBeVisible();
  await salaryDialog.getByLabel("Employer").fill("Talent Nation");
  await salaryDialog.getByLabel("Monthly Salary Amount (₦)").fill("850000");
  await salaryDialog.getByLabel("Expected Payday Day of Month").selectOption("28");
  await salaryDialog.getByRole("button", { name: "Save & Continue" }).click();
  await expect(salaryDialog).toHaveCount(0);

  // Grab provisioned DVA account number from dashboard
  const accountText = await page
    .locator("#salary-account-card")
    .locator(".tabular-money")
    .first()
    .innerText();
  const salaryAccountNumber = accountText.trim();
  expect(salaryAccountNumber).toMatch(/^\d{10}$/);

  // 2. Create 2 Wallets + 1 Beneficiary
  await page.getByRole("link", { name: "Destinations" }).first().click();
  await page.waitForURL("/wallets");

  await page.getByRole("button", { name: "Create Wallet" }).click();
  let walletModal = page.getByRole("dialog", { name: "Create New Wallet" });
  await walletModal.getByLabel("Wallet Name *").fill("Emergency Buffer");
  await walletModal.getByLabel("Select Category").selectOption("EMERGENCY");
  await walletModal.getByLabel("No Targeted Amount").check();
  await walletModal.getByRole("button", { name: "Save Wallet" }).click();
  await expect(walletModal).toHaveCount(0);

  await page.getByRole("button", { name: "Create Wallet" }).click();
  walletModal = page.getByRole("dialog", { name: "Create New Wallet" });
  await walletModal.getByLabel("Wallet Name *").fill("Annual Rent Vault");
  await walletModal.getByLabel("Select Category").selectOption("RENT");
  await walletModal.getByLabel("No Targeted Amount").check();
  await walletModal.getByRole("button", { name: "Save Wallet" }).click();
  await expect(walletModal).toHaveCount(0);

  await page.getByRole("tab", { name: "Beneficiary" }).click();
  await page.waitForURL("/beneficiaries");
  await page.getByRole("button", { name: /Add beneficiary/i }).click();
  const benModal = page.getByRole("dialog", { name: "Add Recipient/Beneficiary" });
  await benModal.getByLabel("Bank Name *").selectOption("058");
  await benModal.getByLabel("Account Number (10 Digits)").fill("0123456789");
  await expect(benModal.getByTestId("resolved-account-name")).toBeVisible({ timeout: 10_000 });
  await benModal.getByLabel("Select Category").selectOption("Family Support");
  await benModal.getByRole("button", { name: "Save Beneficiary" }).click();
  await expect(benModal).toHaveCount(0);

  // 3. Navigate to /split-rules (Empty state + a11y)
  await page.getByRole("link", { name: "Split Rules" }).first().click();
  await page.waitForURL("/split-rules");
  await expect(page.getByText("No split rules configured")).toBeVisible();
  await expectNoSeriousA11yViolations(page, "/split-rules (empty)");

  // Create Rule 1: Percentage 20% to Emergency Buffer (Priority 1)
  await page.getByRole("button", { name: "Add Your First Rule" }).click();
  const ruleModal = page.getByRole("dialog", { name: "Add New Split Rule" });
  await expect(ruleModal).toBeVisible();
  await ruleModal.getByLabel("Rule Name *").fill("Emergency Savings");
  await ruleModal
    .getByLabel("Select destination")
    .selectOption({ label: "Emergency Buffer (Emergency Wallet)" });
  await ruleModal.getByLabel("Percentage of Salary (%) *").fill("20");
  await ruleModal.getByLabel("Execution priority").fill("1");
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "01-create-rule-modal.png") });
  await ruleModal.getByRole("button", { name: "Save Split Rule" }).click();
  await expect(ruleModal).toHaveCount(0);

  // Verify 1-rule-per-destination Reconfigure Guard
  await page.getByRole("button", { name: "Add New Rule" }).click();
  const guardModal = page.getByRole("dialog", { name: "Add New Split Rule" });
  await guardModal.getByLabel("Rule Name *").fill("Duplicate Emergency");
  const dupOption = guardModal
    .getByLabel("Select destination")
    .locator("option", { hasText: "Emergency Buffer" });
  const dupValue = await dupOption.getAttribute("value");
  await guardModal.getByLabel("Select destination").selectOption(dupValue!);
  await expect(guardModal.getByText(/already has rule/i)).toBeVisible();
  await expect(guardModal.getByRole("button", { name: "Reconfigure Existing Rule" })).toBeVisible();
  await guardModal.getByRole("button", { name: "Cancel" }).click();
  await expect(guardModal).toHaveCount(0);

  // Create Rule 2: Fixed ₦50,000 to Beneficiary (Priority 2)
  await page.getByRole("button", { name: "Add New Rule" }).click();
  const benRuleModal = page.getByRole("dialog", { name: "Add New Split Rule" });
  await benRuleModal.getByLabel("Rule Name *").fill("Mom Allowance");
  await benRuleModal.getByRole("button", { name: "Bank Beneficiary" }).click();
  await benRuleModal.getByRole("button", { name: "Fixed Amount (₦)" }).click();
  await benRuleModal.getByLabel("Fixed Amount (₦) *").fill("50000");
  await benRuleModal.getByLabel("Execution priority").fill("2");
  await benRuleModal.getByRole("button", { name: "Save Split Rule" }).click();
  await expect(benRuleModal).toHaveCount(0);

  await expect(page.getByRole("cell", { name: "Emergency Savings", exact: true })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Mom Allowance", exact: true })).toBeVisible();
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, "02-split-rules-populated.png"),
    fullPage: true,
  });
  await expectNoSeriousA11yViolations(page, "/split-rules (populated)");

  // 4. Trigger Automatic Paystack Pay-In (₦850,000 = 85,000,000 kobo)
  await sendSignedPaystackChargeSuccess(
    salaryAccountNumber,
    85_000_000,
    `PSK_E2E_AUTO_${Date.now()}`
  );

  await page.getByRole("link", { name: "Split History" }).click();
  await page.waitForURL("/split-history");
  await expect(page.getByText("Automatic Pay-In").first()).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText("₦220,000.00").first()).toBeVisible();
  await expect(page.getByText("₦630,000.00").first()).toBeVisible();
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, "03-split-history.png"),
    fullPage: true,
  });
  await expectNoSeriousA11yViolations(page, "/split-history");

  // Open Split Execution Detail Modal
  await page.getByRole("button", { name: /Inspect split execution/i }).first().click();
  const detailDialog = page.getByRole("dialog", { name: "Split Execution Breakdown" });
  await expect(detailDialog).toBeVisible();
  await expect(detailDialog.getByText("Emergency Savings")).toBeVisible();
  await expect(detailDialog.getByText("Mom Allowance")).toBeVisible();
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "04-split-execution-detail.png") });
  await detailDialog.getByRole("button", { name: "Close", exact: true }).click();

  // 5. Pause both rules -> send 2nd Paystack Pay-In (₦100,000) -> Resume -> Manual Run Now
  await page.getByRole("link", { name: "Manage Split Rules" }).click();
  await page.waitForURL("/split-rules");
  await page.getByRole("button", { name: "Pause rule Emergency Savings" }).click();
  await expect(page.getByRole("button", { name: "Resume rule Emergency Savings" })).toBeVisible();
  await page.getByRole("button", { name: "Pause rule Mom Allowance" }).click();
  await expect(page.getByRole("button", { name: "Resume rule Mom Allowance" })).toBeVisible();

  await sendSignedPaystackChargeSuccess(
    salaryAccountNumber,
    10_000_000,
    `PSK_E2E_MANUAL_${Date.now()}`
  );

  // Resume rules and reload overview so unallocated banner appears
  await page.getByRole("button", { name: "Resume rule Emergency Savings" }).click();
  await expect(page.getByRole("button", { name: "Pause rule Emergency Savings" })).toBeVisible();
  await page.getByRole("button", { name: "Resume rule Mom Allowance" }).click();
  await expect(page.getByRole("button", { name: "Pause rule Mom Allowance" })).toBeVisible();

  // Open Run Now Preview & Execute (FIFO oldest unallocated deposit has ₦630,000 left -> allocates ₦220,000 leaving ₦410,000)
  await page.getByRole("button", { name: "Run Split Now" }).first().click();
  const runNowDialog = page.getByRole("dialog", { name: "Run Salary Split Now" });
  await expect(runNowDialog).toBeVisible();
  await expect(runNowDialog.getByText("₦630,000.00").first()).toBeVisible();
  await expect(runNowDialog.getByText("₦410,000.00").first()).toBeVisible();
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "05-run-now-preview.png") });

  await runNowDialog.getByRole("button", { name: "Confirm & Run Split" }).click();
  await expect(runNowDialog.getByText("Split Execution Submitted")).toBeVisible({ timeout: 10_000 });
  await runNowDialog.getByRole("link", { name: "View Execution Breakdown" }).click();

  await page.waitForURL(/\/split-history\?execution=/);
  const manualDetail = page.getByRole("dialog", { name: "Split Execution Breakdown" });
  await expect(manualDetail).toBeVisible();
  await expect(manualDetail.getByText("Manual Run Now")).toBeVisible();
  await expect(manualDetail.getByText("₦220,000.00").first()).toBeVisible();
  await manualDetail.getByRole("button", { name: "Close", exact: true }).click();

  // 6. Verify mobile viewport (390px) responsiveness & a11y
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/split-rules");
  await expect(page.getByText("Emergency Savings").first()).toBeVisible();
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, "06-split-rules-mobile.png"),
    fullPage: true,
  });
  await expectNoSeriousA11yViolations(page, "/split-rules (mobile)");
});
