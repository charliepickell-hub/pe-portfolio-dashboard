import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { attainmentPct, companyStatus } from "@/lib/metrics";
import { validatePortfolio } from "@/lib/validate";
import {
  BEAT_THRESHOLD_PCT,
  DEFAULT_SEED,
  MISS_THRESHOLD_PCT,
  generatePortfolio,
  quarterSequence,
  serialize,
} from "@/scripts/generate-portfolio";

const { portfolio, answerKey } = generatePortfolio(DEFAULT_SEED);
const attainment = (c: (typeof portfolio)[number]) => attainmentPct(c.ebitdaLTM, c.ebitdaPlanLTM)!;

describe("generatePortfolio", () => {
  it("is byte-identical for the same seed and differs for another seed", () => {
    expect(serialize(generatePortfolio(DEFAULT_SEED))).toBe(serialize({ portfolio, answerKey }));
    expect(serialize(generatePortfolio(DEFAULT_SEED + 1).portfolio)).not.toBe(serialize(portfolio));
  });

  it("matches the committed data files (run `npm run generate` if this fails)", () => {
    const read = (f: string) => readFileSync(path.resolve(__dirname, "..", "data", f), "utf8");
    expect(read("portfolio.json")).toBe(serialize(portfolio));
    expect(read("answer-key.json")).toBe(serialize(answerKey));
  });

  it("produces 25 valid companies with unique ids across ~6 sectors", () => {
    expect(portfolio).toHaveLength(25);
    expect(validatePortfolio(portfolio)).toEqual([]);
    expect(new Set(portfolio.map((c) => c.id)).size).toBe(25);
    expect(new Set(portfolio.map((c) => c.name)).size).toBe(25);
    const sectors = new Set(portfolio.map((c) => c.sector));
    expect(sectors.size).toBeGreaterThanOrEqual(5);
    expect(sectors.size).toBeLessThanOrEqual(7);
  });

  it("keeps investment dates in 2019–2023 and invested capital in $20–80M", () => {
    for (const c of portfolio) {
      expect(c.investmentDate >= "2019-01-01" && c.investmentDate <= "2023-12-31", c.id).toBe(true);
      expect(c.investedCapital).toBeGreaterThanOrEqual(20);
      expect(c.investedCapital).toBeLessThanOrEqual(80);
      expect(c.exitPlan.targetDate > c.investmentDate).toBe(true);
    }
  });

  it("has 8 consecutive quarters for every company", () => {
    const expected = quarterSequence(portfolio[0].quarterlyFinancials[0].quarter, 8);
    for (const c of portfolio) expect(c.quarterlyFinancials.map((q) => q.quarter)).toEqual(expected);
  });

  it("hits the 15 / 6 / 4 status mix recorded in the answer key", () => {
    const counts = { ahead: 0, "on-track": 0, behind: 0 };
    for (const c of portfolio) counts[companyStatus(c)]++;
    expect(counts).toEqual({ "on-track": 15, behind: 6, ahead: 4 });
    expect(answerKey.statusCounts).toEqual(counts);
  });

  it("plants 2–3 dramatic misses and 1–2 big beats, and nothing else crosses those thresholds", () => {
    expect(answerKey.plantedMisses.length).toBeGreaterThanOrEqual(2);
    expect(answerKey.plantedMisses.length).toBeLessThanOrEqual(3);
    expect(answerKey.plantedBeats.length).toBeGreaterThanOrEqual(1);
    expect(answerKey.plantedBeats.length).toBeLessThanOrEqual(2);
    const misses = portfolio.filter((c) => attainment(c) < MISS_THRESHOLD_PCT).map((c) => c.id).sort();
    const beats = portfolio.filter((c) => attainment(c) > BEAT_THRESHOLD_PCT).map((c) => c.id).sort();
    expect(misses).toEqual(answerKey.plantedMisses);
    expect(beats).toEqual(answerKey.plantedBeats);
  });

  it("is stable across many seeds", () => {
    for (let seed = 1; seed <= 50; seed++) {
      const out = generatePortfolio(seed);
      expect(validatePortfolio(out.portfolio), `seed ${seed}`).toEqual([]);
      expect(out.answerKey.statusCounts).toEqual({ "on-track": 15, behind: 6, ahead: 4 });
    }
  });
});

describe("quarterSequence", () => {
  it("rolls over year boundaries", () => {
    expect(quarterSequence("2024-Q3", 4)).toEqual(["2024-Q3", "2024-Q4", "2025-Q1", "2025-Q2"]);
  });
});
