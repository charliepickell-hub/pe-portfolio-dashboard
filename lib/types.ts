/** All monetary values are in USD millions. Quarters are formatted "YYYY-Qn". */

export type Status = "ahead" | "on-track" | "behind";

export interface QuarterlyFinancials {
  quarter: string;
  revenueActual: number;
  revenuePlan: number;
  ebitdaActual: number;
  ebitdaPlan: number;
}

export interface ExitPlan {
  targetDate: string;
  targetMOIC: number;
}

export interface PortfolioCompany {
  id: string;
  name: string;
  sector: string;
  /** ISO date (YYYY-MM-DD). */
  investmentDate: string;
  investedCapital: number;
  /** Fair value of the fund's position. */
  currentValuation: number;
  /** Planned fair value of the fund's position as of today. */
  valuationPlan: number;
  /** Fund ownership as a fraction (0–1). */
  ownershipPct: number;
  revenueLTM: number;
  ebitdaLTM: number;
  revenuePlanLTM: number;
  ebitdaPlanLTM: number;
  /** Oldest first. LTM fields equal the sum of the last 4 entries. */
  quarterlyFinancials: QuarterlyFinancials[];
  exitPlan: ExitPlan;
}

/** Known answers planted by the data generator; used by tests and E2E evals. */
export interface AnswerKey {
  seed: number | null;
  statusCounts: Record<Status, number>;
  plantedMisses: string[];
  plantedBeats: string[];
}
