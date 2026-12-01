import { attainmentPct, companyStatus, status, varianceToPlan } from "./metrics";
import { toRow } from "./table";
import type { PortfolioCompany, Status } from "./types";

export interface ReportItem {
  id: string;
  name: string;
  sector: string;
  status: Status;
  ebitdaAttainment: number | null;
  revenueVariance: number | null;
  latestEbitdaVariance: number | null;
  quartersBehind: number;
}

function toItem(c: PortfolioCompany): ReportItem {
  const last = c.quarterlyFinancials.at(-1);
  return {
    id: c.id,
    name: c.name,
    sector: c.sector,
    status: companyStatus(c),
    ebitdaAttainment: attainmentPct(c.ebitdaLTM, c.ebitdaPlanLTM),
    revenueVariance: varianceToPlan(c.revenueLTM, c.revenuePlanLTM),
    latestEbitdaVariance: last ? varianceToPlan(last.ebitdaActual, last.ebitdaPlan) : null,
    quartersBehind: c.quarterlyFinancials.filter((q) => status(q.ebitdaActual, q.ebitdaPlan) === "behind").length,
  };
}

const byAttainment = (a: ReportItem, b: ReportItem) =>
  (a.ebitdaAttainment ?? Infinity) - (b.ebitdaAttainment ?? Infinity) || a.name.localeCompare(b.name);

/** Companies behind plan, worst EBITDA attainment first. */
export function concerns(companies: PortfolioCompany[]): ReportItem[] {
  return companies.map(toItem).filter((i) => i.status === "behind").sort(byAttainment);
}

/** Companies ahead of plan, best EBITDA attainment first. */
export function outperformers(companies: PortfolioCompany[]): ReportItem[] {
  return companies.map(toItem).filter((i) => i.status === "ahead").sort((a, b) => byAttainment(b, a));
}

export const CSV_HEADER = [
  "Company",
  "Sector",
  "Invested ($M)",
  "Current value ($M)",
  "MOIC",
  "Revenue LTM ($M)",
  "Revenue plan LTM ($M)",
  "Revenue variance (%)",
  "EBITDA attainment (%)",
  "Status",
];

const cell = (v: string | number | null) => {
  if (v === null) return "";
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};
const round = (v: number | null, d: number) => (v === null ? null : Number(v.toFixed(d)));

export function toCsv(companies: PortfolioCompany[]): string {
  const lines = companies.map((c) => {
    const r = toRow(c);
    return [
      r.name,
      r.sector,
      round(r.invested, 1),
      round(r.currentValue, 1),
      round(r.moic, 2),
      round(r.revenueLTM, 1),
      round(r.revenuePlanLTM, 1),
      round(r.revenueVariance === null ? null : r.revenueVariance * 100, 1),
      round(r.ebitdaAttainment, 1),
      r.status,
    ]
      .map(cell)
      .join(",");
  });
  return [CSV_HEADER.map(cell).join(","), ...lines].join("\n") + "\n";
}
