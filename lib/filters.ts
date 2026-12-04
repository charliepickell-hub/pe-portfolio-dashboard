import { companyStatus, varianceToPlan } from "./metrics";
import { STATUS_ORDER } from "./status-style";
import type { PortfolioCompany, Status } from "./types";

export interface Filters {
  sectors: string[];
  statuses: Status[];
  q: string;
}

export const EMPTY_FILTERS: Filters = { sectors: [], statuses: [], q: "" };

type ParamsLike = { get(name: string): string | null };

const list = (v: string | null) => (v ? v.split(",").map((s) => s.trim()).filter(Boolean) : []);

export function parseFilters(params: ParamsLike): Filters {
  return {
    sectors: list(params.get("sector")),
    statuses: list(params.get("status")).filter((s): s is Status => (STATUS_ORDER as string[]).includes(s)),
    q: params.get("q")?.trim() ?? "",
  };
}

/** Serializes to a query string (no leading `?`); empty filters → "". */
export function filtersToQuery(f: Filters): string {
  const p = new URLSearchParams();
  if (f.sectors.length) p.set("sector", f.sectors.join(","));
  if (f.statuses.length) p.set("status", f.statuses.join(","));
  if (f.q.trim()) p.set("q", f.q.trim());
  return p.toString();
}

export function isFiltered(f: Filters): boolean {
  return f.sectors.length > 0 || f.statuses.length > 0 || f.q.trim() !== "";
}

/** Filters combine with AND; values within one filter combine with OR. Search is case-insensitive on name and sector. */
export function applyFilters(companies: PortfolioCompany[], f: Filters): PortfolioCompany[] {
  const q = f.q.trim().toLowerCase();
  return companies.filter(
    (c) =>
      (f.sectors.length === 0 || f.sectors.includes(c.sector)) &&
      (f.statuses.length === 0 || f.statuses.includes(companyStatus(c))) &&
      (q === "" || c.name.toLowerCase().includes(q) || c.sector.toLowerCase().includes(q)),
  );
}

export function toggle<T>(values: T[], value: T): T[] {
  return values.includes(value) ? values.filter((v) => v !== value) : [...values, value];
}

export interface Mover {
  id: string;
  name: string;
  quarter: string;
  variance: number;
}

/** Largest positive and negative EBITDA variance to plan in each company's latest quarter. Ties break by name. */
export function topMovers(companies: PortfolioCompany[], n = 3): { gainers: Mover[]; decliners: Mover[] } {
  const movers = companies.flatMap((c) => {
    const last = c.quarterlyFinancials.at(-1);
    const variance = last ? varianceToPlan(last.ebitdaActual, last.ebitdaPlan) : null;
    return last && variance !== null ? [{ id: c.id, name: c.name, quarter: last.quarter, variance }] : [];
  });
  const byName = (a: Mover, b: Mover) => a.name.localeCompare(b.name);
  return {
    gainers: movers.filter((m) => m.variance > 0).sort((a, b) => b.variance - a.variance || byName(a, b)).slice(0, n),
    decliners: movers.filter((m) => m.variance < 0).sort((a, b) => a.variance - b.variance || byName(a, b)).slice(0, n),
  };
}
