import { expect, test, type Page } from "@playwright/test";
import answerKey from "../data/answer-key.json";
import portfolio from "../data/portfolio.json";
import { companyStatus } from "../lib/metrics";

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

  test("step 5: drill into the worst planted miss and toggle the trend chart", async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto("/");
    // Default sort puts the worst attainment first; it must be a planted miss.
    const first = page.locator("[data-testid=portfolio-table] tbody tr").first();
    const id = (await first.getAttribute("data-company-id"))!;
    expect(answerKey.plantedMisses).toContain(id);
    await first.locator("td").nth(2).click();
    await expect(page).toHaveURL(`/company/${id}`);
    const company = portfolio.find((c) => c.id === id)!;
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(company.name);
    await expect(page.locator("[data-status]").first()).toHaveAttribute("data-status", "behind");

    const chart = page.getByTestId("trend-chart");
    await expect(chart).toHaveAttribute("data-metric", "ebitda");
    await expect(chart.locator(".recharts-line")).toHaveCount(2);
    await page.getByRole("button", { name: "Revenue" }).click();
    await expect(chart).toHaveAttribute("data-metric", "revenue");
    await expect(page.getByTestId("variance-summary").locator("tbody tr")).toHaveCount(4);

    await page.getByRole("link", { name: "← Portfolio" }).click();
    await expect(page).toHaveURL("/");
    expect(errors).toEqual([]);
  });

  test("step 5b: keyboard Enter on a row opens the company", async ({ page }) => {
    await page.goto("/");
    const row = page.locator("[data-testid=portfolio-table] tbody tr").nth(3);
    const id = await row.getAttribute("data-company-id");
    await row.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(`/company/${id}`);
  });

  test("step 5c: every company page renders and unknown ids 404", async ({ page }) => {
    for (const c of portfolio) {
      const res = await page.goto(`/company/${c.id}`);
      expect(res?.status(), c.id).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(c.name);
    }
    // With Cache Components the static shell streams first, so `next start` may send 200 before
    // notFound() runs (`next dev` sends 404). Assert the not-found UI and noindex instead.
    await page.goto("/company/does-not-exist");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Company not found");
    await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(1);
  });

  test("step 6: filter to a sector + behind, share the URL, then clear", async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto("/");
    const miss = portfolio.find((c) => c.id === answerKey.plantedMisses[0])!;
    const expected = portfolio.filter((c) => c.sector === miss.sector && companyStatus(c) === "behind");
    const rows = page.locator("[data-testid=portfolio-table] tbody tr");

    await page.getByRole("group", { name: "Sector filter" }).getByRole("button", { name: miss.sector }).click();
    await page.getByRole("group", { name: "Status filter" }).getByRole("button", { name: "Behind" }).click();
    await expect(rows).toHaveCount(expected.length);
    await expect(page.locator(`tr[data-company-id="${miss.id}"]`)).toBeVisible();
    await expect(page.getByTestId("filter-count")).toHaveText(`Showing ${expected.length} of ${portfolio.length}`);
    await expect(page.getByTestId("status-counts")).toHaveText(`0 on track / ${expected.length} behind / 0 ahead`);
    await expect(page).toHaveURL(/sector=.*status=behind/);

    // The URL is shareable: reloading keeps the filtered view.
    await page.reload();
    await expect(rows).toHaveCount(expected.length);

    await page.getByRole("button", { name: "Clear filters" }).click();
    await expect(rows).toHaveCount(portfolio.length);

    await page.getByRole("searchbox", { name: "Search companies" }).fill(miss.name.toLowerCase());
    await expect(rows).toHaveCount(1);

    // Real keystrokes at typing speed must not drop characters.
    const search = page.getByRole("searchbox", { name: "Search companies" });
    await search.fill("");
    await search.pressSequentially(miss.name.toUpperCase(), { delay: 40 });
    await expect(search).toHaveValue(miss.name.toUpperCase());
    await expect(rows).toHaveCount(1);

    await page.goto("/");
    await expect(page.getByTestId("movers-negative").locator("[data-mover-id]").first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("step 7: export a filtered report (PDF + CSV) listing the planted misses", async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto("/");
    await page.getByRole("group", { name: "Status filter" }).getByRole("button", { name: "Behind" }).click();
    await expect(page).toHaveURL(/status=behind/);
    await page.getByRole("link", { name: "Generate report" }).click();
    await expect(page).toHaveURL(/\/report\?status=behind/);

    const behind = portfolio.filter((c) => companyStatus(c) === "behind");
    await expect(page.getByTestId("report-scope")).toContainText(`${behind.length} of ${portfolio.length} companies`);
    await expect(page.locator("[data-testid=report-concerns] li")).toHaveCount(answerKey.statusCounts.behind);
    for (const id of answerKey.plantedMisses) {
      await expect(page.locator(`[data-testid=report-concerns] li[data-company-id="${id}"]`)).toBeVisible();
    }
    await expect(page.locator("[data-testid=portfolio-table] tbody tr:visible")).toHaveCount(behind.length);

    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download CSV" }).click()]);
    const csv = await (await download.createReadStream()).toArray();
    const lines = Buffer.concat(csv).toString("utf8").trimEnd().split("\n");
    expect(lines).toHaveLength(behind.length + 1);

    await page.emulateMedia({ media: "print" });
    await expect(page.getByRole("button", { name: "Download CSV" })).toBeHidden();
    // Letter portrait printable width (~7.5in at 96dpi): the table must fit without clipping.
    await page.setViewportSize({ width: 720, height: 1000 });
    const table = page.locator("[data-testid=portfolio-table]:visible");
    const fits = await table.evaluate((t) => t.scrollWidth <= (t.parentElement?.clientWidth ?? 0) + 1);
    expect(fits).toBe(true);
    const pdf = await page.pdf({ format: "Letter", printBackground: true, path: test.info().outputPath("report.pdf") });
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
    expect(errors).toEqual([]);
  });
});
