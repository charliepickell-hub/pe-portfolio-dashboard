import { describe, expect, it } from "vitest";
import { portfolio } from "@/lib/data";
import { applyFilters, EMPTY_FILTERS, filtersToQuery, isFiltered, parseFilters, toggle, topMovers } from "@/lib/filters";
import { companyStatus, varianceToPlan } from "@/lib/metrics";
import type { PortfolioCompany } from "@/lib/types";

describe("applyFilters", () => {
  it("returns everything with empty filters", () => {
    expect(applyFilters(portfolio, EMPTY_FILTERS)).toHaveLength(portfolio.length);
  });
  it("combines filters with AND", () => {
    const sector = portfolio[0].sector;
    const out = applyFilters(portfolio, { sectors: [sector], statuses: ["behind"], q: "" });
    expect(out).toEqual(portfolio.filter((c) => c.sector === sector && companyStatus(c) === "behind"));
  });
  it("ORs values inside one filter", () => {
    const out = applyFilters(portfolio, { ...EMPTY_FILTERS, statuses: ["behind", "ahead"] });
    expect(out).toHaveLength(portfolio.filter((c) => companyStatus(c) !== "on-track").length);
  });
  it("searches name and sector case-insensitively", () => {
    const name = portfolio[0].name;
    expect(applyFilters(portfolio, { ...EMPTY_FILTERS, q: name.toUpperCase() }).map((c) => c.id)).toContain(portfolio[0].id);
    expect(applyFilters(portfolio, { ...EMPTY_FILTERS, q: "  software " }).every((c) => /software/i.test(c.name + c.sector))).toBe(true);
    expect(applyFilters(portfolio, { ...EMPTY_FILTERS, q: "zzz-no-match" })).toEqual([]);
  });
});

describe("URL round trip", () => {
  it("serializes and parses filters", () => {
    const f = { sectors: ["Software", "Consumer"], statuses: ["behind" as const], q: "lab" };
    const q = filtersToQuery(f);
    expect(q).toBe("sector=Software%2CConsumer&status=behind&q=lab");
    expect(parseFilters(new URLSearchParams(q))).toEqual(f);
    expect(filtersToQuery(EMPTY_FILTERS)).toBe("");
  });
  it("drops unknown statuses", () => {
    expect(parseFilters(new URLSearchParams("status=behind,bogus")).statuses).toEqual(["behind"]);
  });
  it("isFiltered / toggle", () => {
    expect(isFiltered(EMPTY_FILTERS)).toBe(false);
    expect(isFiltered({ ...EMPTY_FILTERS, q: "x" })).toBe(true);
    expect(toggle(["a"], "b")).toEqual(["a", "b"]);
    expect(toggle(["a", "b"], "a")).toEqual(["b"]);
  });
});

describe("topMovers", () => {
  const latestVar = (c: PortfolioCompany) => {
    const q = c.quarterlyFinancials.at(-1)!;
    return varianceToPlan(q.ebitdaActual, q.ebitdaPlan)!;
  };
  it("uses the latest quarter and returns the extremes", () => {
    const { gainers, decliners } = topMovers(portfolio);
    const sorted = [...portfolio].sort((a, b) => latestVar(a) - latestVar(b));
    expect(decliners[0].id).toBe(sorted[0].id);
    expect(gainers[0].id).toBe(sorted.at(-1)!.id);
    expect(decliners.every((m) => m.variance < 0)).toBe(true);
    expect(gainers.every((m) => m.variance > 0)).toBe(true);
    expect(decliners[0].quarter).toBe(portfolio[0].quarterlyFinancials.at(-1)!.quarter);
  });
  it("breaks ties by name", () => {
    const base = portfolio[0];
    const q = base.quarterlyFinancials.map((x, i, all) => (i === all.length - 1 ? { ...x, ebitdaActual: 8, ebitdaPlan: 10 } : x));
    const a = { ...base, id: "b", name: "Bravo", quarterlyFinancials: q };
    const b = { ...base, id: "a", name: "Alpha", quarterlyFinancials: q };
    expect(topMovers([a, b]).decliners.map((m) => m.name)).toEqual(["Alpha", "Bravo"]);
  });
});
