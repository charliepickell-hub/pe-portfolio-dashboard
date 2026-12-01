import { describe, expect, it } from "vitest";
import { attainmentBars, growthVsMoic, revenueGrowthLTM, sectorAllocation } from "@/lib/charts";
import { portfolio } from "@/lib/data";
import type { PortfolioCompany } from "@/lib/types";

const totalValue = portfolio.reduce((s, c) => s + c.currentValuation, 0);

describe("sectorAllocation", () => {
  const slices = sectorAllocation(portfolio);
  it("slices add up to total current value and 100%", () => {
    expect(slices.reduce((s, x) => s + x.value, 0)).toBeCloseTo(totalValue);
    expect(slices.reduce((s, x) => s + x.share, 0)).toBeCloseTo(1);
    expect(slices.reduce((s, x) => s + x.count, 0)).toBe(portfolio.length);
  });
  it("has one slice per sector, largest first", () => {
    expect(slices).toHaveLength(new Set(portfolio.map((c) => c.sector)).size);
    for (let i = 1; i < slices.length; i++) expect(slices[i - 1].value).toBeGreaterThanOrEqual(slices[i].value);
  });
  it("handles empty input", () => {
    expect(sectorAllocation([])).toEqual([]);
  });
});

describe("attainmentBars", () => {
  const bars = attainmentBars(portfolio);
  it("has one bar per company sorted worst → best", () => {
    expect(bars).toHaveLength(portfolio.length);
    for (let i = 1; i < bars.length; i++) expect(bars[i - 1].attainment).toBeLessThanOrEqual(bars[i].attainment);
    expect(bars[0].status).toBe("behind");
    expect(bars.at(-1)!.status).toBe("ahead");
  });
  it("omits companies without a positive EBITDA plan", () => {
    const c = { ...portfolio[0], ebitdaPlanLTM: 0 } as PortfolioCompany;
    expect(attainmentBars([c])).toEqual([]);
  });
});

describe("revenueGrowthLTM / growthVsMoic", () => {
  it("computes YoY growth from last 4 vs prior 4 quarters", () => {
    const c = portfolio[0];
    const q = c.quarterlyFinancials;
    const s = (xs: typeof q) => xs.reduce((a, x) => a + x.revenueActual, 0);
    expect(revenueGrowthLTM(c)).toBeCloseTo(s(q.slice(4)) / s(q.slice(0, 4)) - 1);
  });
  it("returns null with fewer than 8 quarters", () => {
    const c = { ...portfolio[0], quarterlyFinancials: portfolio[0].quarterlyFinancials.slice(0, 6) };
    expect(revenueGrowthLTM(c)).toBeNull();
  });
  it("has one point per company", () => {
    const pts = growthVsMoic(portfolio);
    expect(pts).toHaveLength(portfolio.length);
    for (const p of pts) expect(Number.isFinite(p.growth) && Number.isFinite(p.moic)).toBe(true);
  });
});
