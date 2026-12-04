import fs from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const BACKEND_LOG_PATH = process.env.PAYSPLIT_BACKEND_LOG_PATH;
const SCREENSHOT_DIR =
  "/Users/macbookpro/.gemini/antigravity/brain/e61f0db8-7e23-45ee-98d6-eba5485bdf3b/scratch/playwright-destinations";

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

test("customer manages wallets, masked beneficiaries, NUBAN lookup and passes WCAG 2.2 AA", async ({
  page,
}) => {
  test.skip(!BACKEND_LOG_PATH, "Set PAYSPLIT_BACKEND_LOG_PATH to run live destinations E2E");
  test.setTimeout(150_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

  const email = `e2e.dest.${Date.now()}@paysplit.ng`;
  const password = "Password123";

  // 1. Complete Registration + Email OTP + KYC + DVA Salary Setup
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

  // 2. Navigate to Destinations -> Wallets
  await page.getByRole("link", { name: "Destinations" }).first().click();
  await page.waitForURL("/wallets");
  await expect(page.getByRole("heading", { name: "Destinations" })).toBeVisible();
  await expect(page.getByText("No wallets yet")).toBeVisible();
  await expectNoSeriousA11yViolations(page, "/wallets (empty)");

  // Create Wallet with target
  await page.getByRole("button", { name: "Create Wallet" }).click();
  const createWalletDialog = page.getByRole("dialog", { name: "Create New Wallet" });
  await expect(createWalletDialog).toBeVisible();
  await createWalletDialog.getByLabel("Wallet Name *").fill("Emergency Fund");
  await createWalletDialog.getByLabel("Select Category").selectOption("EMERGENCY");
  await createWalletDialog.getByLabel("Budget Target Amount (₦)").fill("150000");
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "02-create-wallet-modal.png") });
  await createWalletDialog.getByRole("button", { name: "Save Wallet" }).click();
  await expect(createWalletDialog).toHaveCount(0);

  // Create Wallet without target
  await page.getByRole("button", { name: "Create Wallet" }).click();
  const secondWalletDialog = page.getByRole("dialog", { name: "Create New Wallet" });
  await secondWalletDialog.getByLabel("Wallet Name *").fill("Flex Spend");
  await secondWalletDialog.getByLabel("Select Category").selectOption("OTHER");
  await secondWalletDialog.getByLabel("No Targeted Amount").check();
  await secondWalletDialog.getByRole("button", { name: "Save Wallet" }).click();
  await expect(secondWalletDialog).toHaveCount(0);

  await expect(page.getByText("Emergency Fund")).toBeVisible();
  await expect(page.getByText("Flex Spend")).toBeVisible();
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, "01-wallets-list.png"),
    fullPage: true,
  });
  await expectNoSeriousA11yViolations(page, "/wallets (populated)");

  // 3. Open Wallet Detail (/wallets/[id])
  await page
    .locator("article", { hasText: "Emergency Fund" })
    .getByRole("link", { name: /View wallet/i })
    .click();
  await page.waitForURL(/\/wallets\/.+/);
  await expect(page.getByText("Available Balance")).toBeVisible();
  await expect(page.getByText("Total Allocated")).toBeVisible();
  await expect(page.getByText("Total Moved back")).toBeVisible();
  await expect(page.getByText("Goal Progress Target")).toBeVisible();
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, "03-wallet-detail.png"),
    fullPage: true,
  });
  await expectNoSeriousA11yViolations(page, "/wallets/[id]");

  // Test Move modal opens
  await page.getByRole("button", { name: "Move" }).click();
  const moveDialog = page.getByRole("dialog", { name: "Move Funds to Salary Account" });
  await expect(moveDialog).toBeVisible();
  await moveDialog.getByRole("button", { name: "Cancel" }).click();
  await expect(moveDialog).toHaveCount(0);

  // Edit Wallet
  await page.getByRole("button", { name: "Edit Wallet" }).click();
  const editWalletDialog = page.getByRole("dialog", { name: "Edit Wallet" });
  await editWalletDialog.getByLabel("Wallet Name *").fill("Emergency Reserve");
  await editWalletDialog.getByRole("button", { name: "Save Changes" }).click();
  await expect(editWalletDialog).toHaveCount(0);
  await expect(page.getByText("Emergency Reserve").first()).toBeVisible();

  // Delete zero-balance wallet cleanly
  await page.getByRole("button", { name: "Delete" }).click();
  const deleteWalletDialog = page.getByRole("dialog", { name: /Delete / });
  await expect(deleteWalletDialog).toBeVisible();
  await deleteWalletDialog.getByRole("button", { name: "Confirm Delete" }).click();
  await page.waitForURL("/wallets");

  // 4. Switch to Beneficiary tab (/beneficiaries)
  await page.getByRole("tab", { name: "Beneficiary" }).click();
  await page.waitForURL("/beneficiaries");
  await expect(page.getByText("No beneficiaries yet")).toBeVisible();
  await expectNoSeriousA11yViolations(page, "/beneficiaries (empty)");

  // Add Beneficiary w/ NUBAN lookup
  await page.getByRole("button", { name: /Add beneficiary/i }).click();
  const addBenDialog = page.getByRole("dialog", { name: "Add Recipient/Beneficiary" });
  await expect(addBenDialog).toBeVisible();
  await addBenDialog.getByLabel("Bank Name *").selectOption("058");
  await addBenDialog.getByLabel("Account Number (10 Digits)").fill("0123456789");
  await expect(addBenDialog.getByTestId("resolved-account-name")).toBeVisible({
    timeout: 10_000,
  });
  await addBenDialog.getByLabel("Select Category").selectOption("Rent");
  await addBenDialog
    .getByLabel("Payment Narration / Reference Note (optional)")
    .fill("Monthly apartment rent");
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "04-add-beneficiary-modal.png") });
  await addBenDialog.getByRole("button", { name: "Save Beneficiary" }).click();
  await expect(addBenDialog).toHaveCount(0);

  await expect(page.getByRole("cell", { name: "******6789" })).toBeVisible();
  await expect(page.getByText("0123456789")).toHaveCount(0);
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, "05-beneficiaries-list.png"),
    fullPage: true,
  });
  await expectNoSeriousA11yViolations(page, "/beneficiaries (populated)");

  // 5. Open Beneficiary Detail (/beneficiaries/[id])
  await page.getByRole("link", { name: /View / }).first().click();
  await page.waitForURL(/\/beneficiaries\/.+/);
  await expect(page.getByTestId("beneficiary-account-number")).toHaveText("******6789");
  await page.getByRole("button", { name: "Reveal account number" }).click();
  await expect(page.getByTestId("beneficiary-account-number")).toHaveText("0123456789");
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, "06-beneficiary-detail.png"),
    fullPage: true,
  });
  await expectNoSeriousA11yViolations(page, "/beneficiaries/[id]");

  // Pause & Delete Beneficiary
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByText("Paused")).toBeVisible();
  await page.getByRole("button", { name: "Delete" }).click();
  const deleteBenDialog = page.getByRole("dialog", { name: /Remove / });
  await deleteBenDialog.getByRole("button", { name: "Confirm Remove" }).click();
  await page.waitForURL("/beneficiaries");
  await expect(page.getByText("No beneficiaries yet")).toBeVisible();
});
