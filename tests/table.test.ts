import { describe, expect, it } from "vitest";
import { portfolio } from "@/lib/data";
import { companyStatus } from "@/lib/metrics";
import { sortRows, toRow, type PortfolioRow, type SortKey } from "@/lib/table";

const rows = portfolio.map(toRow);

function row(overrides: Partial<PortfolioRow>): PortfolioRow {
  return { ...rows[0], ...overrides };
}

describe("toRow", () => {
  it("derives MOIC, revenue variance, EBITDA attainment and status from the company", () => {
    const c = portfolio[0];
    const r = toRow(c);
    expect(r.moic).toBeCloseTo(c.currentValuation / c.investedCapital);
    expect(r.revenueVariance).toBeCloseTo((c.revenueLTM - c.revenuePlanLTM) / c.revenuePlanLTM);
    expect(r.ebitdaAttainment).toBeCloseTo((c.ebitdaLTM / c.ebitdaPlanLTM) * 100);
    expect(r.status).toBe(companyStatus(c));
  });
});

describe("sortRows", () => {
  it("sorts numbers numerically, not lexically", () => {
    const rs = [row({ name: "a", invested: 9 }), row({ name: "b", invested: 10 }), row({ name: "c", invested: 100 })];
    expect(sortRows(rs, "invested", "asc").map((r) => r.invested)).toEqual([9, 10, 100]);
    expect(sortRows(rs, "invested", "desc").map((r) => r.invested)).toEqual([100, 10, 9]);
  });

  it("sorts every column in both directions", () => {
    const keys: SortKey[] = ["name", "sector", "invested", "currentValue", "moic", "revenueLTM", "revenueVariance", "ebitdaAttainment", "status"];
    for (const key of keys) {
      const asc = sortRows(rows, key, "asc");
      const desc = sortRows(rows, key, "desc");
      expect(asc).toHaveLength(rows.length);
      const first = asc[0][key];
      const last = asc.at(-1)![key];
      if (typeof first === "number" && typeof last === "number") expect(first).toBeLessThanOrEqual(last);
      expect(desc[0][key]).toEqual(asc.at(-1)![key]);
    }
  });

  it("ranks status behind → on-track → ahead", () => {
    const rs = [row({ name: "a", status: "ahead" }), row({ name: "b", status: "behind" }), row({ name: "c", status: "on-track" })];
    expect(sortRows(rs, "status", "asc").map((r) => r.status)).toEqual(["behind", "on-track", "ahead"]);
  });

  it("puts nulls last in both directions and breaks ties by name", () => {
    const rs = [row({ name: "z", moic: null }), row({ name: "b", moic: 2 }), row({ name: "a", moic: 2 }), row({ name: "y", moic: null })];
    expect(sortRows(rs, "moic", "asc").map((r) => r.name)).toEqual(["a", "b", "y", "z"]);
    expect(sortRows(rs, "moic", "desc").map((r) => r.name)).toEqual(["a", "b", "y", "z"]);
  });

  it("does not mutate the input", () => {
    const copy = [...rows];
    sortRows(rows, "name", "desc");
    expect(rows).toEqual(copy);
  });
});
