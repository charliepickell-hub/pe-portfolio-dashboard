import { expect, test, type Page } from "@playwright/test";
import answerKey from "../data/answer-key.json";
import portfolio from "../data/portfolio.json";

/**
 * Cumulative demo script. Each ticket adds its step; main must always pass.
 * Assertions use data/answer-key.json (planted misses/beats) as the known answers.
 */
function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

const parseNum = (s: string) => Number(s.replace(/[^0-9.\-−]/g, "").replace("−", "-"));

test.describe("demo", () => {
  test("step 1: dashboard loads with no console errors", async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Portfolio performance vs. plan");
    await expect(page.getByTestId("portfolio-meta")).toContainText(`${portfolio.length} companies`);
    for (const slot of ["fund-summary", "charts", "portfolio-table"]) {
      await expect(page.locator(`[data-slot="${slot}"]`)).toBeVisible();
    }
    expect(errors).toEqual([]);
  });

  test("step 2: table lists every company and flags planted misses as behind", async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto("/");
    const rows = page.locator("[data-testid=portfolio-table] tbody tr");
    await expect(rows).toHaveCount(portfolio.length);

    for (const id of answerKey.plantedMisses) {
      await expect(page.locator(`tr[data-company-id="${id}"] [data-status]`)).toHaveAttribute("data-status", "behind");
    }
    for (const id of answerKey.plantedBeats) {
      await expect(page.locator(`tr[data-company-id="${id}"] [data-status]`)).toHaveAttribute("data-status", "ahead");
    }

    // Default sort is worst EBITDA attainment first, so the first rows are concerns.
    await expect(rows.first().locator("[data-status]")).toHaveAttribute("data-status", "behind");

    // MOIC sorts numerically in both directions.
    const moicHeader = page.getByRole("button", { name: /^MOIC/ });
    const moicCol = 4;
    const moics = async () =>
      (await rows.locator(`td:nth-child(${moicCol + 1})`).allTextContents()).map(parseNum);
    await moicHeader.click();
    const desc = await moics();
    expect(desc).toEqual([...desc].sort((a, b) => b - a));
    await moicHeader.click();
    const asc = await moics();
    expect(asc).toEqual([...asc].sort((a, b) => a - b));
    await expect(page.locator("th", { has: moicHeader })).toHaveAttribute("aria-sort", "ascending");
    expect(errors).toEqual([]);
  });

  test("step 3: fund summary reconciles with the table and the answer key", async ({ page }) => {
    await page.goto("/");
    const c = answerKey.statusCounts;
    await expect(page.getByTestId("status-counts")).toHaveText(`${c["on-track"]} on track / ${c.behind} behind / ${c.ahead} ahead`);
    const totalInvested = portfolio.reduce((s, x) => s + x.investedCapital, 0);
    const totalValue = portfolio.reduce((s, x) => s + x.currentValuation, 0);
    const kpi = (id: string) => page.getByTestId(id).locator("[data-kpi-value]");
    expect(parseNum(await kpi("kpi-invested").innerText())).toBeCloseTo(totalInvested >= 1000 ? totalInvested / 1000 : totalInvested, 1);
    expect(parseNum(await kpi("kpi-moic").innerText())).toBeCloseTo(totalValue / totalInvested, 2);
  });

  test("step 4: charts render one shape per sector / company", async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto("/");
    const sectors = new Set(portfolio.map((c) => c.sector)).size;
    await expect(page.locator("[data-testid=chart-sector] .recharts-pie-sector")).toHaveCount(sectors);
    await expect(page.locator("[data-testid=chart-attainment] .recharts-bar-rectangle")).toHaveCount(portfolio.length);
    await expect(page.locator("[data-testid=chart-growth] .recharts-scatter-symbol")).toHaveCount(portfolio.length);
    expect(errors).toEqual([]);
  });
});
