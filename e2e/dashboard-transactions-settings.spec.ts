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
  "/Users/macbookpro/.gemini/antigravity/brain/1d46c52d-204d-4a6b-a621-f67d49833dfa/scratch/playwright-slice65";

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

test("customer uses populated dashboard, transactions, CSV/PDF exports, notifications, and settings end-to-end", async ({
  page,
}) => {
  test.skip(!BACKEND_LOG_PATH, "Set PAYSPLIT_BACKEND_LOG_PATH to run live Slice 6.5 E2E");
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

  const email = `e2e.s65.${Date.now()}@paysplit.ng`;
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

  const salaryAccountNumber = (
    await page.locator("#salary-account-card").locator(".tabular-money").first().innerText()
  ).trim();
  expect(salaryAccountNumber).toMatch(/^\d{10}$/);

  // 2. Create 1 Wallet + 1 Beneficiary + 2 Split Rules
  await page.getByRole("link", { name: "Destinations" }).first().click();
  await page.waitForURL("/wallets");
  await page.getByRole("button", { name: "Create Wallet" }).click();
  const walletModal = page.getByRole("dialog", { name: "Create New Wallet" });
  await walletModal.getByLabel("Wallet Name *").fill("Emergency Buffer");
  await walletModal.getByLabel("Select Category").selectOption("EMERGENCY");
  await walletModal.getByLabel("Budget Target Amount (₦)").fill("500000");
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

  await page.getByRole("link", { name: "Split Rules" }).first().click();
  await page.waitForURL("/split-rules");
  await page.getByRole("button", { name: "Add Your First Rule" }).click();
  const wRuleModal = page.getByRole("dialog", { name: "Add New Split Rule" });
  await wRuleModal.getByLabel("Rule Name *").fill("Emergency Savings");
  await wRuleModal.getByLabel("Percentage of Salary (%) *").fill("20");
  await wRuleModal.getByLabel("Execution priority").fill("1");
  await wRuleModal.getByRole("button", { name: "Save Split Rule" }).click();
  await expect(wRuleModal).toHaveCount(0);

  await page.getByRole("button", { name: "Add New Rule" }).click();
  const bRuleModal = page.getByRole("dialog", { name: "Add New Split Rule" });
  await bRuleModal.getByLabel("Rule Name *").fill("Mom Allowance");
  await bRuleModal.getByRole("button", { name: "Bank Beneficiary" }).click();
  await bRuleModal.getByRole("button", { name: "Fixed Amount (₦)" }).click();
  await bRuleModal.getByLabel("Fixed Amount (₦) *").fill("50000");
  await bRuleModal.getByLabel("Execution priority").fill("2");
  await bRuleModal.getByRole("button", { name: "Save Split Rule" }).click();
  await expect(bRuleModal).toHaveCount(0);

  // 3. Trigger Automatic Paystack Pay-In (₦850,000)
  await sendSignedPaystackChargeSuccess(
    salaryAccountNumber,
    85_000_000,
    `PSK_S65_${Date.now()}`
  );

  // 4. Inspect Populated Dashboard (desktop + mobile)
  await page.getByRole("link", { name: "Dashboard" }).first().click();
  await page.waitForURL("/dashboard");
  await expect(page.getByText("Salary Account Balance")).toBeVisible();
  await expect(page.getByText("₦630,000.00").first()).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText("₦220,000.00").first()).toBeVisible();
  await expect(page.getByText("₦170,000.00").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Salary Allocation & Split Cash Flow" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Salary Partition" })).toBeVisible();

  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, "01-dashboard-populated.png"),
    fullPage: true,
  });
  await expectNoSeriousA11yViolations(page, "/dashboard (populated)");

  // Check Notifications Bell
  await page.getByRole("button", { name: /Notifications/i }).click();
  const notifDialog = page.getByRole("dialog", { name: "Notifications" });
  await expect(notifDialog).toBeVisible();
  await expect(notifDialog.getByText("Salary deposit confirmed")).toBeVisible();
  await notifDialog.getByRole("button", { name: "Mark all read" }).click();
  await notifDialog.getByRole("button", { name: "Close dialog" }).click();

  // 5. Navigate to /transactions -> inspect ledger, receipt modal, CSV/PDF exports
  await page.getByRole("link", { name: "Transactions" }).first().click();
  await page.waitForURL("/transactions");
  await expect(page.getByText("Transaction & Splits History")).toBeVisible();
  await expect(page.getByText("Salary from Talent Nation Payroll").first()).toBeVisible();
  await expect(page.getByText("******6789").first()).toBeVisible();
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, "02-transactions.png"),
    fullPage: true,
  });
  await expectNoSeriousA11yViolations(page, "/transactions");

  // Open Receipt Modal & Verify Live BFF Proxy Downloads
  await page.getByRole("button", { name: /View receipt/i }).first().click();
  const receiptDialog = page.getByRole("dialog", { name: "Transaction Receipt" });
  await expect(receiptDialog).toBeVisible();
  await expect(receiptDialog.getByText("Double-Entry Ledger Postings")).toBeVisible();
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "03-transaction-receipt.png") });
  await receiptDialog.getByRole("button", { name: "Close", exact: true }).click();

  const csvRes = await page.evaluate(async () => {
    const r = await fetch("/api/proxy/v1/transactions/statement.csv", { credentials: "same-origin" });
    return { status: r.status, type: r.headers.get("content-type"), text: await r.text() };
  });
  expect(csvRes.status).toBe(200);
  expect(csvRes.type).toContain("text/csv");
  expect(csvRes.text).toContain("Summary,Net Movement");

  const pdfRes = await page.evaluate(async () => {
    const r = await fetch("/api/proxy/v1/transactions/statement.pdf", { credentials: "same-origin" });
    const buf = await r.arrayBuffer();
    const head = String.fromCharCode(...new Uint8Array(buf).slice(0, 5));
    return { status: r.status, type: r.headers.get("content-type"), head };
  });
  expect(pdfRes.status).toBe(200);
  expect(pdfRes.type).toContain("application/pdf");
  expect(pdfRes.head).toBe("%PDF-");

  // 6. Navigate to /settings -> profile update, notification toggles, JSON export
  await page.goto("/settings");
  await expect(page.getByRole("heading", { name: "Profile & Settings" })).toBeVisible();
  await page.getByLabel("First Name").fill("Paul-Updated");
  await page.getByRole("button", { name: "Save Profile Changes" }).click();
  await expect(page.getByText("Profile settings updated.")).toBeVisible();
  await expectNoSeriousA11yViolations(page, "/settings (profile)");

  await page.getByRole("tab", { name: "Notifications" }).click();
  await expect(page.getByText("Notification Preferences")).toBeVisible();
  await page.getByRole("button", { name: "Save Preferences" }).click();
  await expect(page.getByText("Notification preferences saved.")).toBeVisible();
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, "04-settings-notifications.png"),
    fullPage: true,
  });

  await page.getByRole("tab", { name: "Security & Data" }).click();
  const exportRes = await page.evaluate(async () => {
    const r = await fetch("/api/proxy/v1/profile/export", { credentials: "same-origin" });
    return { status: r.status, json: await r.json() };
  });
  expect(exportRes.status).toBe(200);
  expect(exportRes.json.profile.firstName).toBe("Paul-Updated");

  // 7. Mobile Dashboard + Transactions WCAG 2.2 AA
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard");
  await expect(page.getByText("Salary Account Balance")).toBeVisible();
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, "05-dashboard-mobile.png"),
    fullPage: true,
  });
  await expectNoSeriousA11yViolations(page, "/dashboard (mobile)");
});
