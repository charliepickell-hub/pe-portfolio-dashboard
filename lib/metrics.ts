import type { PortfolioCompany, Status } from "./types";

/** EBITDA attainment band: within ±5% of plan is "on-track" (boundaries inclusive). */
export const STATUS_BAND = 0.05;

export function moic(currentValue: number, invested: number): number | null {
  if (invested <= 0) return null;
  return currentValue / invested;
}

/** (actual − plan) / |plan| as a fraction. Null when plan is 0. */
export function varianceToPlan(actual: number, plan: number): number | null {
  if (plan === 0) return null;
  return (actual - plan) / Math.abs(plan);
}

/** actual / plan × 100. Null when plan ≤ 0, where attainment is not meaningful. */
export function attainmentPct(actual: number, plan: number): number | null {
  if (plan <= 0) return null;
  return (actual / plan) * 100;
}

/**
 * Classifies EBITDA performance vs. plan. Uses variance so negative plans
 * are handled: for positive plans this equals attainment outside 95%–105%.
 */
export function status(ebitdaActual: number, ebitdaPlan: number): Status {
  const variance = varianceToPlan(ebitdaActual, ebitdaPlan);
  if (variance === null) {
    if (ebitdaActual > 0) return "ahead";
    if (ebitdaActual < 0) return "behind";
    return "on-track";
  }
  // Round to avoid floating-point noise exactly at the band edges.
  const v = Math.round(variance * 1e9) / 1e9;
  if (v > STATUS_BAND) return "ahead";
  if (v < -STATUS_BAND) return "behind";
  return "on-track";
}

export function companyStatus(
  c: Pick<PortfolioCompany, "ebitdaLTM" | "ebitdaPlanLTM">,
): Status {
  return status(c.ebitdaLTM, c.ebitdaPlanLTM);
}
