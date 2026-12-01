import { describe, expect, it } from "vitest";
import { companyDetail, quarterEndDate } from "@/lib/company";
import { answerKey, getCompany, portfolio } from "@/lib/data";

describe("quarterEndDate", () => {
  it("returns the last day of the quarter", () => {
    expect(quarterEndDate("2026-Q3")).toBe("2026-09-30");
    expect(quarterEndDate("2024-Q4")).toBe("2024-12-31");
    expect(quarterEndDate("2025-Q1")).toBe("2025-03-31");
  });
});

describe("companyDetail", () => {
  const c = portfolio[0];
  const d = companyDetail(c, "2026-09-30");

  it("compares MOIC with the exit target", () => {
    expect(d.moic).toBeCloseTo(c.currentValuation / c.investedCapital);
    expect(d.moicProgress).toBeCloseTo(d.moic! / c.exitPlan.targetMOIC);
  });

  it("builds LTM and latest-quarter variance lines", () => {
    const last = c.quarterlyFinancials.at(-1)!;
    expect(d.lines.map((l) => l.label)).toEqual(["Revenue LTM", "EBITDA LTM", `Revenue ${last.quarter}`, `EBITDA ${last.quarter}`]);
    expect(d.lines[1].variance).toBeCloseTo((c.ebitdaLTM - c.ebitdaPlanLTM) / c.ebitdaPlanLTM);
    expect(d.lines[3].actual).toBe(last.ebitdaActual);
  });

  it("counts quarters with EBITDA behind plan; planted misses have several", () => {
    for (const id of answerKey.plantedMisses) {
      expect(companyDetail(getCompany(id)!, "2026-09-30").ebitdaQuartersBehind).toBeGreaterThanOrEqual(2);
    }
  });

  it("computes holding period and time to exit", () => {
    expect(d.yearsHeld).toBeGreaterThan(0);
    expect(typeof d.yearsToExit).toBe("number");
  });
});
