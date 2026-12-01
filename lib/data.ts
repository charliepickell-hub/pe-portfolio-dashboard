import portfolioJson from "@/data/portfolio.json";
import answerKeyJson from "@/data/answer-key.json";
import type { AnswerKey, PortfolioCompany } from "./types";

/** Single import point for portfolio data. Contract is enforced by tests/data-contract.test.ts. */
export const portfolio = portfolioJson as PortfolioCompany[];
export const answerKey = answerKeyJson as AnswerKey;

export function getCompany(id: string): PortfolioCompany | undefined {
  return portfolio.find((c) => c.id === id);
}

/** Most recent quarter present in the data, e.g. "2026-Q3". */
export const latestQuarter: string =
  portfolio
    .flatMap((c) => c.quarterlyFinancials.map((q) => q.quarter))
    .sort()
    .at(-1) ?? "";
