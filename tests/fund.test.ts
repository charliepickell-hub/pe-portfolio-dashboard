import { describe, expect, it } from "vitest";
import { answerKey, portfolio } from "@/lib/data";
import { fundSummary } from "@/lib/fund";
import { toRow } from "@/lib/table";
import type { PortfolioCompany } from "@/lib/types";

const s = fundSummary(portfolio);
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

describe("fundSummary", () => {
  it("reconciles totals with the table rows", () => {
    const rows = portfolio.map(toRow);
    expect(s.totalInvested).toBeCloseTo(sum(rows.map((r) => r.invested)));
    expect(s.totalValue).toBeCloseTo(sum(rows.map((r) => r.currentValue)));
  });

  it("computes gross MOIC as total value ÷ total invested, not an average of MOICs", () => {
    expect(s.grossMoic).toBeCloseTo(s.totalValue / s.totalInvested);
    const a = { ...portfolio[0], investedCapital: 10, currentValuation: 30 } as PortfolioCompany;
    const b = { ...portfolio[1], investedCapital: 90, currentValuation: 90 } as PortfolioCompany;
    expect(fundSummary([a, b]).grossMoic).toBeCloseTo(1.2); // average of MOICs would be 2.0
  });

  it("weights revenue attainment by plan (Σ actual ÷ Σ plan)", () => {
    const a = { ...portfolio[0], revenueLTM: 50, revenuePlanLTM: 100 } as PortfolioCompany;
    const b = { ...portfolio[1], revenueLTM: 10, revenuePlanLTM: 5 } as PortfolioCompany;
    expect(fundSummary([a, b]).revenueAttainment).toBeCloseTo((60 / 105) * 100);
    expect(s.revenueAttainment).toBeCloseTo((sum(portfolio.map((c) => c.revenueLTM)) / sum(portfolio.map((c) => c.revenuePlanLTM))) * 100);
  });

  it("status counts add up to the company count and match the answer key", () => {
    expect(sum(Object.values(s.statusCounts))).toBe(portfolio.length);
    expect(s.statusCounts).toEqual(answerKey.statusCounts);
  });

  it("handles an empty portfolio", () => {
    const e = fundSummary([]);
    expect(e.grossMoic).toBeNull();
    expect(e.revenueAttainment).toBeNull();
    expect(e.statusCounts).toEqual({ ahead: 0, "on-track": 0, behind: 0 });
  });
});
