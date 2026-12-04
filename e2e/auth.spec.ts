import fs from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const BACKEND_LOG_PATH = process.env.PAYSPLIT_BACKEND_LOG_PATH;
const SCREENSHOT_DIR =
  "/Users/macbookpro/.gemini/antigravity/brain/e61f0db8-7e23-45ee-98d6-eba5485bdf3b/scratch/playwright-auth";

async function waitForDevOtpForEmail(email: string, logPath: string): Promise<string> {
  const escaped = email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`DEV_EMAIL_DISPATCH to=${escaped} .*devOtp=(\\d{6})`, "g");

  for (let i = 0; i < 20; i++) {
    if (fs.existsSync(logPath)) {
      const content = fs.readFileSync(logPath, "utf8");
      const matches = [...content.matchAll(pattern)];
      const latest = matches.at(-1);
      if (latest?.[1]) {
        return latest[1];
      }
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for DEV_EMAIL_DISPATCH OTP for ${email}`);
}

test("auth modals launch from landing hero, close via Escape or X, and pass WCAG 2.2 AA", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

  // 1. Landing Hero screenshot & axe check
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "We automate salary partitions"
  );
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "01-landing.png") });

  // 2. Open Login Modal from header CTA
  await page.getByRole("link", { name: /^Login/i }).click();
  await page.waitForURL("/login");
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "Welcome back!" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Close modal" })).toBeVisible();
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "02-login-modal.png") });

  // Close Login Modal with Escape -> returns to Landing Page
  await page.keyboard.press("Escape");
  await page.waitForURL("/");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // 3. Open Create Account Modal from Get Started CTA
  await page.getByRole("link", { name: /Get Started/i }).click();
  await page.waitForURL("/register");
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 1, name: "Create an account" })
  ).toBeVisible();
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "03-register-modal.png") });

  // Close Create Account Modal with X button -> returns to Landing Page
  await page.getByRole("button", { name: "Close modal" }).click();
  await page.waitForURL("/");

  // 4. Verify Email OTP modal preview screenshot
  await page.goto("/verify-email?email=olivia@untitledui.com");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "04-verify-otp-modal.png") });

  // 5. Run WCAG 2.2 AA accessibility audit across all auth routes + landing page
  for (const route of ["/", "/login", "/register", "/verify-email?email=olivia@untitledui.com", "/admin/login"]) {
    await page.goto(route);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    if (route === "/admin/login") {
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, "06-admin-login.png") });
    }
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
      .analyze();
    const seriousOrCritical = results.violations.filter(
      (v) => v.impact === "serious" || v.impact === "critical"
    );
    expect(seriousOrCritical, `A11y violations on ${route}`).toEqual([]);
  }
});

test("customer registration, 6-digit OTP verification, Welcome modal, dashboard session, logout, and login work end-to-end", async ({
  page,
  context,
}) => {
  test.skip(!BACKEND_LOG_PATH, "Set PAYSPLIT_BACKEND_LOG_PATH to run live OTP verification E2E");
  await page.setViewportSize({ width: 1440, height: 900 });
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

  const uniqueEmail = `e2e.customer.${Date.now()}@paysplit.ng`;
  const password = "Password123";

  await page.goto("/register");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByLabel("First Name").fill("Ada");
  await page.getByLabel("Last Name").fill("Okafor");
  await page.getByLabel("Email").fill(uniqueEmail);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm Password").fill(password);
  await page.getByRole("button", { name: "Confirm" }).click();

  await page.waitForURL(/\/verify-email/);
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Please check your email" })).toBeVisible();

  const realOtp = await waitForDevOtpForEmail(uniqueEmail, BACKEND_LOG_PATH!);
  const wrongOtp = realOtp === "000000" ? "111111" : "000000";

  for (let i = 0; i < 6; i++) {
    await page.getByLabel(`Digit ${i + 1} of 6`).fill(wrongOtp[i]!);
  }
  await page.getByRole("button", { name: "Verify email" }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "invalid or has expired" })
  ).toBeVisible();

  for (let i = 0; i < 6; i++) {
    await page.getByLabel(`Digit ${i + 1} of 6`).fill(realOtp[i]!);
  }
  await page.getByRole("button", { name: "Verify email" }).click();

  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Welcome to PaySplit, Ada" })).toBeVisible();
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "05-welcome-modal.png") });
  await page.getByRole("link", { name: "Go to Dashboard" }).click();

  await page.waitForURL("/dashboard");
  await expect(page.getByRole("heading", { name: "Good day, Ada!" })).toBeVisible();

  // Verify HttpOnly session cookie exists and no token is stored in Web Storage
  const cookies = await context.cookies();
  const sessionCookie = cookies.find((c) => c.name === "ps_session");
  expect(sessionCookie).toBeDefined();
  expect(sessionCookie?.httpOnly).toBe(true);

  const storageDump = await page.evaluate(() => ({
    localLen: window.localStorage.length,
    sessionLen: window.sessionStorage.length,
  }));
  expect(storageDump.localLen).toBe(0);
  expect(storageDump.sessionLen).toBe(0);

  // Sign out and confirm redirect to login modal
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("/login");
  await expect(page.getByRole("dialog")).toBeVisible();

  // Confirm customer cannot sign into Admin portal
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(uniqueEmail);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Confirm" }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Invalid email address or password" })
  ).toBeVisible();

  // Log back in as customer
  await page.goto("/login");
  await page.getByLabel("Email").fill(uniqueEmail);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Confirm" }).click();
  await page.waitForURL("/dashboard");
  await expect(page.getByRole("heading", { name: "Good day, Ada!" })).toBeVisible();
});

test("admin login and isolated admin portal session work end-to-end", async ({ page, context }) => {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill("admin@paysplit.ng");
  await page.getByLabel("Password", { exact: true }).fill("AdminPaySplit123!");
  await page.getByRole("button", { name: "Confirm" }).click();

  await page.waitForURL("/admin");
  await expect(page.getByRole("heading", { name: "Welcome, Marcus!" })).toBeVisible();

  const cookies = await context.cookies();
  const adminCookie = cookies.find((c) => c.name === "ps_admin_session");
  expect(adminCookie).toBeDefined();
  expect(adminCookie?.httpOnly).toBe(true);

  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("/admin/login");
});
