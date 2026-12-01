import type { PortfolioCompany } from "./types";

const QUARTER_RE = /^\d{4}-Q[1-4]$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isNum(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

/** Returns a list of contract violations; empty means valid. */
export function validatePortfolio(data: unknown): string[] {
  const errors: string[] = [];
  if (!Array.isArray(data)) return ["portfolio must be an array"];
  const ids = new Set<string>();
  data.forEach((c: Record<string, unknown>, i) => {
    const at = `[${i}]${typeof c?.id === "string" ? ` ${c.id}` : ""}`;
    for (const k of ["id", "name", "sector"]) {
      if (typeof c?.[k] !== "string" || !(c[k] as string).length) errors.push(`${at}: ${k} must be a non-empty string`);
    }
    if (typeof c?.investmentDate !== "string" || !DATE_RE.test(c.investmentDate)) errors.push(`${at}: investmentDate must be YYYY-MM-DD`);
    for (const k of ["investedCapital", "currentValuation", "valuationPlan", "ownershipPct", "revenueLTM", "ebitdaLTM", "revenuePlanLTM", "ebitdaPlanLTM"]) {
      if (!isNum(c?.[k])) errors.push(`${at}: ${k} must be a number`);
    }
    if (isNum(c?.ownershipPct) && (c.ownershipPct <= 0 || c.ownershipPct > 1)) errors.push(`${at}: ownershipPct must be in (0, 1]`);
    if (typeof c?.id === "string") {
      if (ids.has(c.id)) errors.push(`${at}: duplicate id`);
      ids.add(c.id);
    }
    const q = c?.quarterlyFinancials;
    if (!Array.isArray(q) || q.length < 4) {
      errors.push(`${at}: quarterlyFinancials must have at least 4 entries`);
    } else {
      q.forEach((row: Record<string, unknown>, j) => {
        if (typeof row?.quarter !== "string" || !QUARTER_RE.test(row.quarter)) errors.push(`${at}: quarterlyFinancials[${j}].quarter must be YYYY-Qn`);
        for (const k of ["revenueActual", "revenuePlan", "ebitdaActual", "ebitdaPlan"]) {
          if (!isNum(row?.[k])) errors.push(`${at}: quarterlyFinancials[${j}].${k} must be a number`);
        }
      });
    }
    const exit = c?.exitPlan as Record<string, unknown> | undefined;
    if (typeof exit?.targetDate !== "string" || !DATE_RE.test(exit.targetDate)) errors.push(`${at}: exitPlan.targetDate must be YYYY-MM-DD`);
    if (!isNum(exit?.targetMOIC)) errors.push(`${at}: exitPlan.targetMOIC must be a number`);
  });
  return errors;
}

export function assertPortfolio(data: unknown): PortfolioCompany[] {
  const errors = validatePortfolio(data);
  if (errors.length) throw new Error(`Invalid portfolio data:\n${errors.join("\n")}`);
  return data as PortfolioCompany[];
}
