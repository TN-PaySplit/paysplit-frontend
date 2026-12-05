import fs from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const BACKEND_LOG_PATH = process.env.PAYSPLIT_BACKEND_LOG_PATH;
const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL || "admin@paysplit.ng";
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || "AdminPaySplit123!";
const SCREENSHOT_DIR =
  "/Users/macbookpro/.gemini/antigravity/brain/1d46c52d-204d-4a6b-a621-f67d49833dfa/scratch/playwright-slice66";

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

test("admin portal manages users, KYC/suspension, test salary pay-in, transactions, audit log, settings, and WCAG 2.2 AA", async ({
  browser,
}) => {
  test.skip(!BACKEND_LOG_PATH, "Set PAYSPLIT_BACKEND_LOG_PATH to run live Slice 6.6 Admin E2E");
  test.setTimeout(180_000);
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

  // Part 1: Onboard a customer and assert strict customer -> admin isolation
  const customerContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const customerPage = await customerContext.newPage();

  const customerEmail = `e2e.s66.${Date.now()}@paysplit.ng`;
  const customerPassword = "Password123";

  await customerPage.goto("/register");
  await customerPage.getByLabel("First Name").fill("Chidi");
  await customerPage.getByLabel("Last Name").fill("Okafor");
  await customerPage.getByLabel("Email").fill(customerEmail);
  await customerPage.getByLabel("Password", { exact: true }).fill(customerPassword);
  await customerPage.getByLabel("Confirm Password").fill(customerPassword);
  await customerPage.getByRole("button", { name: "Confirm" }).click();
  await customerPage.waitForURL(/\/verify-email/);

  const otp = await waitForDevOtpForEmail(customerEmail, BACKEND_LOG_PATH!);
  for (let i = 0; i < 6; i++) {
    await customerPage.getByLabel(`Digit ${i + 1} of 6`).fill(otp[i]!);
  }
  await customerPage.getByRole("button", { name: "Verify email" }).click();
  await customerPage.getByRole("link", { name: "Continue to KYC" }).click();

  await customerPage.waitForURL("/onboarding/profile");
  await customerPage.getByLabel("Country", { exact: true }).selectOption("NG");
  await customerPage.getByLabel("Mobile Phone Number").fill("803 456 7891");
  await customerPage.getByRole("button", { name: "Continue" }).click();

  await customerPage.waitForURL("/onboarding/kyc");
  await customerPage.getByLabel("11-Digit BVN").fill("22234918239");
  await customerPage.getByRole("button", { name: "Verify BVN" }).click();

  await customerPage.waitForURL("/onboarding/liveness");
  await customerPage.getByRole("button", { name: "Take shot" }).click();
  const approvedDialog = customerPage.getByRole("dialog", { name: "Identity Approved" });
  await expect(approvedDialog).toBeVisible();
  await approvedDialog.getByRole("link", { name: "Continue to Setup Checklist" }).click();

  await customerPage.waitForURL(/\/dashboard\?setup=salary/);
  const salaryDialog = customerPage.getByRole("dialog", { name: "Configure your Salary Partitions" });
  await expect(salaryDialog).toBeVisible();
  await salaryDialog.getByLabel("Employer").fill("PaySplit QA Corp");
  await salaryDialog.getByLabel("Monthly Salary Amount (₦)").fill("500000");
  await salaryDialog.getByLabel("Expected Payday Day of Month").selectOption("25");
  await salaryDialog.getByRole("button", { name: "Save & Continue" }).click();
  await expect(salaryDialog).toHaveCount(0);

  // Create 1 Wallet + 1 Split Rule so Admin Test Pay-In splits automatically
  await customerPage.getByRole("link", { name: "Destinations" }).first().click();
  await customerPage.waitForURL("/wallets");
  await customerPage.getByRole("button", { name: "Create Wallet" }).click();
  const walletModal = customerPage.getByRole("dialog", { name: "Create New Wallet" });
  await walletModal.getByLabel("Wallet Name *").fill("QA Vault");
  await walletModal.getByLabel("Select Category").selectOption("SAVINGS");
  await walletModal.getByLabel("Budget Target Amount (₦)").fill("300000");
  await walletModal.getByRole("button", { name: "Save Wallet" }).click();
  await expect(walletModal).toHaveCount(0);

  await customerPage.getByRole("link", { name: "Split Rules" }).first().click();
  await customerPage.waitForURL("/split-rules");
  await customerPage.getByRole("button", { name: "Add Your First Rule" }).click();
  const ruleModal = customerPage.getByRole("dialog", { name: "Add New Split Rule" });
  await ruleModal.getByLabel("Rule Name *").fill("QA Savings 30%");
  await ruleModal.getByLabel("Percentage of Salary (%) *").fill("30");
  await ruleModal.getByLabel("Execution priority").fill("1");
  await ruleModal.getByRole("button", { name: "Save Split Rule" }).click();
  await expect(ruleModal).toHaveCount(0);

  // Verify customer cookies cannot call admin proxy routes
  const customerAdminProbeStatus = await customerPage.evaluate(async () => {
    const res = await fetch("/api/proxy/v1/admin/overview");
    return res.status;
  });
  expect([401, 403]).toContain(customerAdminProbeStatus);
  await customerContext.close();

  // Part 2: Admin Portal Authentication & Workflows
  const adminContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const adminPage = await adminContext.newPage();

  await adminPage.goto("/admin/login");
  await adminPage.getByLabel("Email").fill(ADMIN_EMAIL);
  await adminPage.getByLabel("Password", { exact: true }).fill(ADMIN_PASSWORD);
  await adminPage.getByRole("button", { name: "Confirm" }).click();

  await adminPage.waitForURL("/admin");
  await expect(adminPage.getByRole("heading", { level: 1 })).toContainText(/Good (Morning|Afternoon|Evening)/);
  await expect(adminPage.getByText("Recent Users")).toBeVisible();
  await expect(adminPage.getByText("Recent Salary Payments")).toBeVisible();
  await adminPage.screenshot({ path: path.join(SCREENSHOT_DIR, "01-admin-overview.png") });
  await expectNoSeriousA11yViolations(adminPage, "admin-overview-desktop");

  // Search Manage Users & Inspect Customer Detail
  await adminPage.getByRole("link", { name: "Manage Users" }).first().click();
  await adminPage.waitForURL("/admin/users");
  await adminPage.getByLabel("Search customers by name or email").fill(customerEmail);
  await expect(adminPage.getByRole("table").getByText("Chidi Okafor")).toBeVisible({
    timeout: 10_000,
  });
  await expectNoSeriousA11yViolations(adminPage, "admin-users-desktop");

  await adminPage.getByRole("link", { name: "View details for Chidi Okafor" }).click();
  await adminPage.waitForURL(/\/admin\/users\/[0-9a-f-]+$/);
  const userDetailUrl = adminPage.url();
  await expect(adminPage.getByRole("heading", { level: 1, name: "Chidi Okafor" })).toBeVisible();
  await expect(adminPage.getByText("Identity & Compliance (KYC)")).toBeVisible();
  await adminPage.screenshot({ path: path.join(SCREENSHOT_DIR, "02-admin-user-detail.png") });
  await expectNoSeriousA11yViolations(adminPage, "admin-user-detail-desktop");

  // Suspend -> Reactivate customer account
  await adminPage.getByRole("button", { name: "Suspend Account" }).click();
  const suspendDialog = adminPage.getByRole("dialog", { name: "Suspend Customer Account" });
  await expect(suspendDialog).toBeVisible();
  await suspendDialog.getByLabel("Audit Reason (optional)").fill("E2E suspension audit check");
  await suspendDialog.getByRole("button", { name: "Confirm Suspension" }).click();
  await expect(suspendDialog).toHaveCount(0);
  await expect(adminPage.getByText("Customer account suspended and all active sessions revoked.")).toBeVisible();

  await adminPage.getByRole("button", { name: "Reactivate Account" }).click();
  const reactivateDialog = adminPage.getByRole("dialog", { name: "Reactivate Customer Account" });
  await expect(reactivateDialog).toBeVisible();
  await reactivateDialog.getByRole("button", { name: "Confirm Reactivation" }).click();
  await expect(reactivateDialog).toHaveCount(0);
  await expect(adminPage.getByText("Customer account reactivated and audit log updated.")).toBeVisible();

  // Trigger Test Salary Pay-In from dedicated /admin/pay-in page
  await adminPage.getByRole("link", { name: "Test Pay-In" }).first().click();
  await adminPage.waitForURL("/admin/pay-in");
  const select = adminPage.getByLabel("Target Verified Customer");
  await expect(select).toBeVisible();
  const targetOptionValue = await select.evaluate((el, email) => {
    const selectEl = el as HTMLSelectElement;
    const match = Array.from(selectEl.options).find((opt) => opt.text.includes(email));
    return match ? match.value : "";
  }, customerEmail);
  expect(targetOptionValue, `Customer ${customerEmail} present in Test Pay-In selector`).not.toBe("");
  await select.selectOption(targetOptionValue);

  await adminPage.getByLabel("Deposit Amount (NGN)").fill("500000");
  await adminPage.getByLabel("Employer / Sender Name").fill("PaySplit QA Payroll");
  await adminPage.getByLabel("Audit Notes (optional)").fill("Slice 6.6 automated pay-in run");
  await adminPage.getByRole("button", { name: "Credit Test Salary Pay-In" }).click();

  await expect(adminPage.getByText("Test salary deposit recorded")).toBeVisible({ timeout: 10_000 });
  await expect(adminPage.getByText("PaySplit QA Payroll").first()).toBeVisible();
  await adminPage.screenshot({ path: path.join(SCREENSHOT_DIR, "03-admin-payin.png") });
  await expectNoSeriousA11yViolations(adminPage, "admin-payin-desktop");

  // Platform Transactions + Audit Log
  await adminPage.getByRole("link", { name: "Transactions" }).first().click();
  await adminPage.waitForURL("/admin/transactions");
  await expect(adminPage.getByRole("heading", { level: 1 })).toContainText("Platform Ledger");
  await expect(adminPage.getByText(/Showing \d+ of /)).toBeVisible({ timeout: 10_000 });
  await adminPage.screenshot({ path: path.join(SCREENSHOT_DIR, "04-admin-transactions.png") });
  await expectNoSeriousA11yViolations(adminPage, "admin-transactions-desktop");

  await adminPage.getByRole("tab", { name: "Audit Log" }).click();
  await expect(adminPage.getByText("ADMIN_TEST_PAYIN_TRIGGERED").first()).toBeVisible({
    timeout: 10_000,
  });
  await expect(adminPage.getByText("ADMIN_USER_SUSPENDED").first()).toBeVisible();
  await expectNoSeriousA11yViolations(adminPage, "admin-audit-log-desktop");

  // Admin Settings & System Health
  await adminPage.getByRole("link", { name: "Settings" }).first().click();
  await adminPage.waitForURL("/admin/settings");
  await expect(adminPage.getByText("Paystack Sandbox")).toBeVisible();
  await expect(adminPage.getByText("Dojah Verification")).toBeVisible();
  await expect(adminPage.getByText("Resend Email")).toBeVisible();
  await adminPage.getByLabel("Phone Number").fill("+2348099990000");
  await adminPage.getByRole("button", { name: "Save Profile Changes" }).click();
  await expect(adminPage.getByText("Administrator profile updated.")).toBeVisible();
  await adminPage.screenshot({ path: path.join(SCREENSHOT_DIR, "05-admin-settings.png") });
  await expectNoSeriousA11yViolations(adminPage, "admin-settings-desktop");

  // Mobile Viewport Check (390px)
  await adminPage.setViewportSize({ width: 390, height: 844 });
  await adminPage.goto("/admin");
  await expect(adminPage.getByText("Recent Users")).toBeVisible({ timeout: 10_000 });
  await adminPage.screenshot({ path: path.join(SCREENSHOT_DIR, "06-admin-overview-mobile.png") });
  await expectNoSeriousA11yViolations(adminPage, "admin-overview-mobile");

  await adminPage.goto(userDetailUrl);
  await expectNoSeriousA11yViolations(adminPage, "admin-user-detail-mobile");

  await adminPage.goto("/admin/pay-in");
  await expectNoSeriousA11yViolations(adminPage, "admin-payin-mobile");

  await adminContext.close();
});
