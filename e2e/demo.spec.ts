import { expect, test } from "@playwright/test";
import answerKey from "../data/answer-key.json";
import portfolio from "../data/portfolio.json";

/**
 * Cumulative demo script. Each ticket adds its step; main must always pass.
 * Assertions use data/answer-key.json (planted misses/beats) as the known answers.
 */
test.describe("demo", () => {
  test("step 1: dashboard loads with no console errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(e.message));

    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Portfolio performance vs. plan");
    await expect(page.getByTestId("portfolio-meta")).toContainText(`${portfolio.length} companies`);
    for (const slot of ["fund-summary", "charts", "portfolio-table"]) {
      await expect(page.locator(`[data-slot="${slot}"]`)).toBeVisible();
    }
    expect(answerKey.statusCounts).toBeDefined();
    expect(errors).toEqual([]);
  });
});
