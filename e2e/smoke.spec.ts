import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("landing page foundation renders cleanly with no serious accessibility violations", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();

  const seriousOrCritical = results.violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical"
  );
  expect(seriousOrCritical).toEqual([]);
});

test("frontend BFF proxy connects end-to-end to backend health endpoint", async ({ request }) => {
  const response = await request.get("/api/proxy/v1/system/health");
  expect(response.status()).toBe(200);
  const body = (await response.json()) as { status: string; service: string; timestamp: string };
  expect(body.status).toBe("UP");
  expect(body.service).toBe("paysplit-backend");
  expect(body.timestamp).toBeTruthy();
});
