import { attainmentPct, moic, status, varianceToPlan } from "./metrics";
import type { PortfolioCompany, Status } from "./types";

export interface VarianceLine {
  label: string;
  actual: number;
  plan: number;
  variance: number | null;
  attainment: number | null;
  status: Status;
}

export interface CompanyDetail {
  moic: number | null;
  targetMOIC: number;
  /** Current MOIC as a share of exit target MOIC (0–1+). */
  moicProgress: number | null;
  valuationVariance: number | null;
  lines: VarianceLine[];
  latestQuarter: string;
  /** Quarters in the series where EBITDA was more than 5% below plan. */
  ebitdaQuartersBehind: number;
  quarterCount: number;
  yearsHeld: number;
  yearsToExit: number;
}

function line(label: string, actual: number, plan: number): VarianceLine {
  return {
    label,
    actual,
    plan,
    variance: varianceToPlan(actual, plan),
    attainment: attainmentPct(actual, plan),
    status: status(actual, plan),
  };
}

const YEAR_MS = 365.25 * 24 * 3600 * 1000;

export function companyDetail(c: PortfolioCompany, asOf: string): CompanyDetail {
  const q = c.quarterlyFinancials;
  const last = q[q.length - 1];
  const m = moic(c.currentValuation, c.investedCapital);
  return {
    moic: m,
    targetMOIC: c.exitPlan.targetMOIC,
    moicProgress: m === null || c.exitPlan.targetMOIC <= 0 ? null : m / c.exitPlan.targetMOIC,
    valuationVariance: varianceToPlan(c.currentValuation, c.valuationPlan),
    lines: [
      line("Revenue LTM", c.revenueLTM, c.revenuePlanLTM),
      line("EBITDA LTM", c.ebitdaLTM, c.ebitdaPlanLTM),
      line(`Revenue ${last.quarter}`, last.revenueActual, last.revenuePlan),
      line(`EBITDA ${last.quarter}`, last.ebitdaActual, last.ebitdaPlan),
    ],
    latestQuarter: last.quarter,
    ebitdaQuartersBehind: q.filter((x) => status(x.ebitdaActual, x.ebitdaPlan) === "behind").length,
    quarterCount: q.length,
    yearsHeld: (Date.parse(asOf) - Date.parse(c.investmentDate)) / YEAR_MS,
    yearsToExit: (Date.parse(c.exitPlan.targetDate) - Date.parse(asOf)) / YEAR_MS,
  };
}

/** Last calendar day of a `YYYY-Qn` quarter, as YYYY-MM-DD. */
export function quarterEndDate(quarter: string): string {
  const [y, n] = quarter.split("-Q").map(Number);
  return new Date(Date.UTC(y, n * 3, 0)).toISOString().slice(0, 10);
}
