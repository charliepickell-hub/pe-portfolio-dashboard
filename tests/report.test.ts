import { describe, expect, it } from "vitest";
import { answerKey, portfolio } from "@/lib/data";
import { companyStatus } from "@/lib/metrics";
import { concerns, CSV_HEADER, outperformers, toCsv } from "@/lib/report";

describe("concerns / outperformers", () => {
  it("lists every behind company, worst first, including all planted misses", () => {
    const c = concerns(portfolio);
    expect(c).toHaveLength(answerKey.statusCounts.behind);
    for (const id of answerKey.plantedMisses) expect(c.map((i) => i.id)).toContain(id);
    const att = c.map((i) => i.ebitdaAttainment!);
    expect(att).toEqual([...att].sort((a, b) => a - b));
    expect(answerKey.plantedMisses).toContain(c[0].id);
  });
  it("lists every ahead company, best first, including the planted beats", () => {
    const o = outperformers(portfolio);
    expect(o).toHaveLength(answerKey.statusCounts.ahead);
    for (const id of answerKey.plantedBeats) expect(o.map((i) => i.id)).toContain(id);
    expect(o.every((i) => companyStatus(portfolio.find((c) => c.id === i.id)!) === "ahead")).toBe(true);
  });
});

describe("toCsv", () => {
  it("has a header plus one row per company", () => {
    const lines = toCsv(portfolio).trimEnd().split("\n");
    expect(lines[0]).toBe(CSV_HEADER.join(","));
    expect(lines).toHaveLength(portfolio.length + 1);
  });
  it("escapes commas and quotes", () => {
    const c = { ...portfolio[0], name: 'Acme, "Holdings"' };
    expect(toCsv([c]).split("\n")[1].startsWith('"Acme, ""Holdings""",')).toBe(true);
  });
  it("writes numbers rounded and status raw", () => {
    const row = toCsv([portfolio[0]]).split("\n")[1].split(",");
    expect(row.at(-1)).toBe(companyStatus(portfolio[0]));
    expect(Number(row[2])).toBeCloseTo(portfolio[0].investedCapital, 1);
  });
});
