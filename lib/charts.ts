import { attainmentPct, companyStatus, moic } from "./metrics";
import type { PortfolioCompany, Status } from "./types";

export const SECTOR_COLORS = ["#1e3a8a", "#2563eb", "#0891b2", "#0d9488", "#7c3aed", "#64748b", "#ca8a04", "#db2777"];

export interface SectorSlice {
  sector: string;
  value: number;
  share: number;
  count: number;
}

export interface AttainmentBar {
  id: string;
  name: string;
  attainment: number;
  status: Status;
}

export interface GrowthPoint {
  id: string;
  name: string;
  /** Revenue growth, LTM vs prior LTM, as a fraction. */
  growth: number;
  moic: number;
  value: number;
  status: Status;
}

/** Current-value allocation by sector, largest first. */
export function sectorAllocation(companies: PortfolioCompany[]): SectorSlice[] {
  const bySector = new Map<string, { value: number; count: number }>();
  for (const c of companies) {
    const s = bySector.get(c.sector) ?? { value: 0, count: 0 };
    s.value += c.currentValuation;
    s.count += 1;
    bySector.set(c.sector, s);
  }
  const total = [...bySector.values()].reduce((sum, s) => sum + s.value, 0);
  return [...bySector]
    .map(([sector, s]) => ({ sector, value: s.value, count: s.count, share: total > 0 ? s.value / total : 0 }))
    .sort((a, b) => b.value - a.value || a.sector.localeCompare(b.sector));
}

/** LTM EBITDA attainment per company, worst first. Companies with no positive plan are omitted. */
export function attainmentBars(companies: PortfolioCompany[]): AttainmentBar[] {
  return companies
    .flatMap((c) => {
      const attainment = attainmentPct(c.ebitdaLTM, c.ebitdaPlanLTM);
      return attainment === null ? [] : [{ id: c.id, name: c.name, attainment, status: companyStatus(c) }];
    })
    .sort((a, b) => a.attainment - b.attainment || a.name.localeCompare(b.name));
}

/** YoY revenue growth: last 4 quarters of actuals vs the 4 before. Null without 8 quarters. */
export function revenueGrowthLTM(c: PortfolioCompany): number | null {
  const q = c.quarterlyFinancials;
  if (q.length < 8) return null;
  const sum = (xs: typeof q) => xs.reduce((s, x) => s + x.revenueActual, 0);
  const prior = sum(q.slice(-8, -4));
  return prior > 0 ? sum(q.slice(-4)) / prior - 1 : null;
}

export function growthVsMoic(companies: PortfolioCompany[]): GrowthPoint[] {
  return companies.flatMap((c) => {
    const growth = revenueGrowthLTM(c);
    const m = moic(c.currentValuation, c.investedCapital);
    return growth === null || m === null
      ? []
      : [{ id: c.id, name: c.name, growth, moic: m, value: c.currentValuation, status: companyStatus(c) }];
  });
}
