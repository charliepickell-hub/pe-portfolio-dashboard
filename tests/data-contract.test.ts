import { describe, expect, it } from "vitest";
import sample from "@/data/portfolio.sample.json";
import { answerKey, portfolio } from "@/lib/data";
import { companyStatus } from "@/lib/metrics";
import { validatePortfolio } from "@/lib/validate";
import type { PortfolioCompany, Status } from "@/lib/types";

function checkLtm(companies: PortfolioCompany[]) {
  for (const c of companies) {
    const last4 = c.quarterlyFinancials.slice(-4);
    const sum = (k: "revenueActual" | "revenuePlan" | "ebitdaActual" | "ebitdaPlan") =>
      last4.reduce((s, q) => s + q[k], 0);
    expect(Math.abs(c.revenueLTM - sum("revenueActual")), `${c.id} revenueLTM`).toBeLessThan(0.011);
    expect(Math.abs(c.revenuePlanLTM - sum("revenuePlan")), `${c.id} revenuePlanLTM`).toBeLessThan(0.011);
    expect(Math.abs(c.ebitdaLTM - sum("ebitdaActual")), `${c.id} ebitdaLTM`).toBeLessThan(0.011);
    expect(Math.abs(c.ebitdaPlanLTM - sum("ebitdaPlan")), `${c.id} ebitdaPlanLTM`).toBeLessThan(0.011);
  }
}

describe.each([
  ["portfolio.sample.json", sample as PortfolioCompany[]],
  ["portfolio.json", portfolio],
])("%s", (_name, data) => {
  it("matches the PortfolioCompany contract", () => {
    expect(validatePortfolio(data)).toEqual([]);
  });
  it("has LTM fields equal to the sum of the last 4 quarters", () => {
    checkLtm(data);
  });
  it("has quarters in ascending order", () => {
    for (const c of data) {
      const qs = c.quarterlyFinancials.map((q) => q.quarter);
      expect(qs).toEqual([...qs].sort());
    }
  });
});

describe("answer-key.json", () => {
  it("status counts match computed statuses", () => {
    const counts: Record<Status, number> = { ahead: 0, "on-track": 0, behind: 0 };
    for (const c of portfolio) counts[companyStatus(c)]++;
    expect(counts).toEqual(answerKey.statusCounts);
  });
  it("planted misses are behind and planted beats are ahead", () => {
    const byId = new Map(portfolio.map((c) => [c.id, c]));
    for (const id of answerKey.plantedMisses) expect(companyStatus(byId.get(id)!), id).toBe("behind");
    for (const id of answerKey.plantedBeats) expect(companyStatus(byId.get(id)!), id).toBe("ahead");
  });
});

describe("validatePortfolio", () => {
  it("rejects non-arrays and malformed companies", () => {
    expect(validatePortfolio({})).toEqual(["portfolio must be an array"]);
    const bad = [{ ...portfolio[0], id: "", ownershipPct: 2, quarterlyFinancials: [] }];
    const errors = validatePortfolio(bad);
    expect(errors.some((e) => e.includes("id must be"))).toBe(true);
    expect(errors.some((e) => e.includes("ownershipPct"))).toBe(true);
    expect(errors.some((e) => e.includes("quarterlyFinancials"))).toBe(true);
  });
  it("rejects duplicate ids", () => {
    expect(validatePortfolio([portfolio[0], portfolio[0]]).some((e) => e.includes("duplicate"))).toBe(true);
  });
});
