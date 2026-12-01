import { attainmentPct, companyStatus, moic, varianceToPlan } from "./metrics";
import type { PortfolioCompany, Status } from "./types";

export interface PortfolioRow {
  id: string;
  name: string;
  sector: string;
  invested: number;
  currentValue: number;
  moic: number | null;
  revenueLTM: number;
  revenuePlanLTM: number;
  revenueVariance: number | null;
  ebitdaAttainment: number | null;
  status: Status;
}

export type SortKey = Exclude<keyof PortfolioRow, "id" | "revenuePlanLTM">;
export type SortDir = "asc" | "desc";

const STATUS_RANK: Record<Status, number> = { behind: 0, "on-track": 1, ahead: 2 };

export function toRow(c: PortfolioCompany): PortfolioRow {
  return {
    id: c.id,
    name: c.name,
    sector: c.sector,
    invested: c.investedCapital,
    currentValue: c.currentValuation,
    moic: moic(c.currentValuation, c.investedCapital),
    revenueLTM: c.revenueLTM,
    revenuePlanLTM: c.revenuePlanLTM,
    revenueVariance: varianceToPlan(c.revenueLTM, c.revenuePlanLTM),
    ebitdaAttainment: attainmentPct(c.ebitdaLTM, c.ebitdaPlanLTM),
    status: companyStatus(c),
  };
}

/** Sorts a copy. Nulls always sort last; ties fall back to name. */
export function sortRows(rows: PortfolioRow[], key: SortKey, dir: SortDir): PortfolioRow[] {
  const sign = dir === "asc" ? 1 : -1;
  const value = (r: PortfolioRow): string | number | null =>
    key === "status" ? STATUS_RANK[r.status] : r[key];
  return [...rows].sort((a, b) => {
    const va = value(a);
    const vb = value(b);
    if (va === null && vb === null) return a.name.localeCompare(b.name);
    if (va === null) return 1;
    if (vb === null) return -1;
    const cmp = typeof va === "string" && typeof vb === "string" ? va.localeCompare(vb) : (va as number) - (vb as number);
    return cmp !== 0 ? cmp * sign : a.name.localeCompare(b.name);
  });
}
