import { attainmentPct, companyStatus, moic } from "./metrics";
import type { PortfolioCompany, Status } from "./types";

export interface FundSummaryData {
  companyCount: number;
  totalInvested: number;
  totalValue: number;
  totalValuationPlan: number;
  /** Total value ÷ total invested (not an average of company MOICs). */
  grossMoic: number | null;
  /** Σ revenue actual ÷ Σ revenue plan × 100. */
  revenueAttainment: number | null;
  /** Σ EBITDA actual ÷ Σ EBITDA plan × 100. */
  ebitdaAttainment: number | null;
  statusCounts: Record<Status, number>;
}

const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);

export function fundSummary(companies: PortfolioCompany[]): FundSummaryData {
  const totalInvested = sum(companies.map((c) => c.investedCapital));
  const totalValue = sum(companies.map((c) => c.currentValuation));
  const statusCounts: Record<Status, number> = { ahead: 0, "on-track": 0, behind: 0 };
  for (const c of companies) statusCounts[companyStatus(c)]++;
  return {
    companyCount: companies.length,
    totalInvested,
    totalValue,
    totalValuationPlan: sum(companies.map((c) => c.valuationPlan)),
    grossMoic: moic(totalValue, totalInvested),
    revenueAttainment: attainmentPct(sum(companies.map((c) => c.revenueLTM)), sum(companies.map((c) => c.revenuePlanLTM))),
    ebitdaAttainment: attainmentPct(sum(companies.map((c) => c.ebitdaLTM)), sum(companies.map((c) => c.ebitdaPlanLTM))),
    statusCounts,
  };
}
