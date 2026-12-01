/**
 * Deterministic synthetic portfolio generator.
 * Usage: npm run generate [-- --seed 123]
 * Writes data/portfolio.json and data/answer-key.json.
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { attainmentPct, companyStatus } from "../lib/metrics";
import type { AnswerKey, PortfolioCompany, QuarterlyFinancials, Status } from "../lib/types";

export const DEFAULT_SEED = 20261201;
export const FIRST_QUARTER = "2024-Q4";
export const QUARTER_COUNT = 8;
export const AS_OF_DATE = "2026-09-30";
export const MISS_THRESHOLD_PCT = 80;
export const BEAT_THRESHOLD_PCT = 120;

type Archetype = "on-track" | "behind" | "ahead" | "dramatic-miss" | "big-beat";

const ARCHETYPE_MIX: [Archetype, number][] = [
  ["on-track", 15],
  ["behind", 3],
  ["dramatic-miss", 3],
  ["ahead", 2],
  ["big-beat", 2],
];

const ATTAINMENT_RANGE: Record<Archetype, [number, number]> = {
  "on-track": [0.97, 1.03],
  behind: [0.84, 0.93],
  "dramatic-miss": [0.55, 0.74],
  ahead: [1.07, 1.16],
  "big-beat": [1.25, 1.4],
};

interface SectorProfile {
  margin: [number, number];
  quarterlyGrowth: [number, number];
  names: string[];
}

const SECTORS: Record<string, SectorProfile> = {
  Software: {
    margin: [0.22, 0.32],
    quarterlyGrowth: [0.03, 0.05],
    names: ["Northwind Logistics Software", "Cobalt Ledger", "Brightline Analytics", "Vantage Field Systems", "Arcwise Security", "Tessellate Data"],
  },
  "Healthcare Services": {
    margin: [0.12, 0.18],
    quarterlyGrowth: [0.02, 0.035],
    names: ["Harbor Point Healthcare", "Summit Ridge Dental Partners", "Clearwater Physical Therapy", "Meridian Home Health", "Bluestem Veterinary Group", "Pinecrest Behavioral Health"],
  },
  Industrials: {
    margin: [0.12, 0.18],
    quarterlyGrowth: [0.01, 0.025],
    names: ["Ironbridge Fabrication", "Keystone Fluid Controls", "Granite Peak Packaging", "Atlas Precision Components", "Redline Coatings", "Sterling Valve & Pump"],
  },
  Consumer: {
    margin: [0.1, 0.16],
    quarterlyGrowth: [0.015, 0.03],
    names: ["Copper Kettle Brands", "Trailhead Outfitters", "Lumen Beauty Co.", "Orchard Lane Foods", "Driftwood Home", "Fable Pet Supply"],
  },
  "Business Services": {
    margin: [0.15, 0.22],
    quarterlyGrowth: [0.02, 0.035],
    names: ["Beacon Facility Services", "Clearpath Compliance", "Northstar Staffing Group", "Relay Field Services", "Ridgeway Testing Labs", "Tandem Payroll Solutions"],
  },
  "Financial Services": {
    margin: [0.2, 0.3],
    quarterlyGrowth: [0.02, 0.04],
    names: ["Fairharbor Insurance Services", "Ledgerline Wealth Partners", "Crestmark Specialty Lending", "Pillar Benefits Administration", "Silverleaf Title Group", "Anchor Point Claims"],
  },
};

/** Mulberry32: small, fast, deterministic PRNG. */
function createRng(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const range = ([min, max]: [number, number]) => min + (max - min) * next();
  const int = (min: number, max: number) => Math.floor(min + (max - min + 1) * next());
  const noise = (amplitude: number) => (next() * 2 - 1) * amplitude;
  function shuffle<T>(items: T[]): T[] {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
  return { next, range, int, noise, shuffle };
}

const round = (n: number, digits: number) => Math.round(n * 10 ** digits) / 10 ** digits;
const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
const slugify = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function quarterSequence(first: string, count: number): string[] {
  const [y, q] = first.split("-Q").map(Number);
  return Array.from({ length: count }, (_, i) => {
    const idx = y * 4 + (q - 1) + i;
    return `${Math.floor(idx / 4)}-Q${(idx % 4) + 1}`;
  });
}

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function yearsBetween(a: string, b: string): number {
  return (Date.parse(b) - Date.parse(a)) / (365.25 * 24 * 3600 * 1000);
}

function generateCompany(
  rng: ReturnType<typeof createRng>,
  name: string,
  sector: string,
  archetype: Archetype,
  quarters: string[],
): PortfolioCompany {
  const profile = SECTORS[sector];

  const investmentDate = isoDate(new Date(Date.UTC(2019, 0, 1) + rng.next() * (Date.UTC(2023, 11, 31) - Date.UTC(2019, 0, 1))));
  const investedCapital = round(rng.range([20, 80]), 1);
  const ownershipPct = round(rng.range([0.35, 0.9]), 2);

  // Plan: size the business from the entry valuation, then project forward.
  const entryEv = investedCapital / ownershipPct;
  const entryEbitdaAnnual = entryEv / rng.range([9, 14]);
  const yearsToPlanStart = yearsBetween(investmentDate, "2024-10-01");
  const margin = rng.range(profile.margin);
  const g = rng.range(profile.quarterlyGrowth);
  const marginExpansion = rng.range([0, 0.08]);
  const baseEbitdaQ = (entryEbitdaAnnual / 4) * (1 + g * 2.5) ** yearsToPlanStart;
  const baseRevenueQ = baseEbitdaQ / margin;

  const revenuePlan = quarters.map((_, i) => round(baseRevenueQ * (1 + g) ** i * (1 + rng.noise(0.01)), 2));
  const ebitdaPlan = revenuePlan.map((r, i) => round(r * margin * (1 + (marginExpansion * i) / (quarters.length - 1)), 2));

  // Actuals: drift from plan toward the archetype's LTM EBITDA attainment.
  const target = rng.range(ATTAINMENT_RANGE[archetype]);
  const shape = archetype === "dramatic-miss" ? 2.2 : archetype === "big-beat" ? 1.4 : rng.range([0.6, 1.4]);
  const revenueTarget = 1 + (target - 1) * rng.range([0.4, 0.65]);

  const revenueActual = revenuePlan.map((p, i) => {
    const ramp = ((i + 1) / quarters.length) ** shape;
    return round(p * (1 + (revenueTarget - 1) * ramp) * (1 + rng.noise(0.015)), 2);
  });
  const rawEbitda = ebitdaPlan.map((p, i) => {
    const ramp = ((i + 1) / quarters.length) ** shape;
    return p * (1 + (target - 1) * ramp) * (1 + rng.noise(0.025));
  });

  // Rescale the last 4 quarters so LTM attainment lands exactly on target.
  const n = quarters.length;
  const ebitdaPlanLTM = round(sum(ebitdaPlan.slice(n - 4)), 2);
  const desiredLTM = target * ebitdaPlanLTM;
  const k = desiredLTM / sum(rawEbitda.slice(n - 4));
  const ebitdaActual = rawEbitda.map((v, i) => round(i >= n - 4 ? v * k : v, 2));
  ebitdaActual[n - 1] = round(desiredLTM - sum(ebitdaActual.slice(n - 4, n - 1)), 2);

  const quarterlyFinancials: QuarterlyFinancials[] = quarters.map((quarter, i) => ({
    quarter,
    revenueActual: revenueActual[i],
    revenuePlan: revenuePlan[i],
    ebitdaActual: ebitdaActual[i],
    ebitdaPlan: ebitdaPlan[i],
  }));

  const holdYears = rng.range([4.5, 6.5]);
  const targetMOIC = round(rng.range([2.0, 3.2]), 1);
  const heldYears = yearsBetween(investmentDate, AS_OF_DATE);
  const planMoicNow = 1 + (targetMOIC - 1) * Math.min(1, heldYears / holdYears) ** 1.1;
  const valuationPlan = round(investedCapital * planMoicNow, 1);
  const currentValuation = round(valuationPlan * target ** 1.6 * (1 + rng.noise(0.05)), 1);
  const exitDate = new Date(Date.parse(investmentDate) + holdYears * 365.25 * 24 * 3600 * 1000);

  return {
    id: slugify(name),
    name,
    sector,
    investmentDate,
    investedCapital,
    currentValuation,
    valuationPlan,
    ownershipPct,
    revenueLTM: round(sum(revenueActual.slice(n - 4)), 2),
    ebitdaLTM: round(sum(ebitdaActual.slice(n - 4)), 2),
    revenuePlanLTM: round(sum(revenuePlan.slice(n - 4)), 2),
    ebitdaPlanLTM,
    quarterlyFinancials,
    exitPlan: { targetDate: isoDate(exitDate), targetMOIC },
  };
}

export function generatePortfolio(seed = DEFAULT_SEED): { portfolio: PortfolioCompany[]; answerKey: AnswerKey } {
  const rng = createRng(seed);
  const quarters = quarterSequence(FIRST_QUARTER, QUARTER_COUNT);
  const archetypes = rng.shuffle(ARCHETYPE_MIX.flatMap(([a, count]) => Array<Archetype>(count).fill(a)));

  const sectorNames = Object.keys(SECTORS);
  const sectorSlots = rng.shuffle(
    Array.from({ length: archetypes.length }, (_, i) => sectorNames[i % sectorNames.length]),
  );
  const namePools = Object.fromEntries(sectorNames.map((s) => [s, rng.shuffle(SECTORS[s].names)]));

  const companies = archetypes.map((archetype, i) => {
    const sector = sectorSlots[i];
    const name = namePools[sector].pop()!;
    return { archetype, company: generateCompany(rng, name, sector, archetype, quarters) };
  });

  const statusCounts: Record<Status, number> = { ahead: 0, "on-track": 0, behind: 0 };
  for (const { archetype, company } of companies) {
    const s = companyStatus(company);
    statusCounts[s]++;
    const expected: Status = archetype === "dramatic-miss" ? "behind" : archetype === "big-beat" ? "ahead" : archetype;
    if (s !== expected) throw new Error(`${company.id}: expected ${expected}, got ${s}`);
  }

  const portfolio = companies.map((c) => c.company).sort((a, b) => a.name.localeCompare(b.name));
  return {
    portfolio,
    answerKey: {
      seed,
      statusCounts,
      plantedMisses: companies.filter((c) => c.archetype === "dramatic-miss").map((c) => c.company.id).sort(),
      plantedBeats: companies.filter((c) => c.archetype === "big-beat").map((c) => c.company.id).sort(),
    },
  };
}

export function serialize(value: unknown): string {
  return JSON.stringify(value, null, 2) + "\n";
}

function summarize(portfolio: PortfolioCompany[], answerKey: AnswerKey): string {
  const sectors = new Map<string, number>();
  for (const c of portfolio) sectors.set(c.sector, (sectors.get(c.sector) ?? 0) + 1);
  const att = (c: PortfolioCompany) => attainmentPct(c.ebitdaLTM, c.ebitdaPlanLTM)!.toFixed(1);
  const byId = new Map(portfolio.map((c) => [c.id, c]));
  return [
    `seed ${answerKey.seed} · ${portfolio.length} companies`,
    `status: ${answerKey.statusCounts["on-track"]} on track / ${answerKey.statusCounts.behind} behind / ${answerKey.statusCounts.ahead} ahead`,
    `sectors: ${[...sectors].map(([s, n]) => `${s} ${n}`).join(", ")}`,
    `planted misses: ${answerKey.plantedMisses.map((id) => `${byId.get(id)!.name} (${att(byId.get(id)!)}%)`).join(", ")}`,
    `planted beats: ${answerKey.plantedBeats.map((id) => `${byId.get(id)!.name} (${att(byId.get(id)!)}%)`).join(", ")}`,
  ].join("\n");
}

function main() {
  const seedArg = process.argv.indexOf("--seed");
  const seed = seedArg >= 0 ? Number(process.argv[seedArg + 1]) : DEFAULT_SEED;
  if (!Number.isInteger(seed)) throw new Error("--seed must be an integer");
  const { portfolio, answerKey } = generatePortfolio(seed);
  const dataDir = path.resolve(import.meta.dirname, "..", "data");
  writeFileSync(path.join(dataDir, "portfolio.json"), serialize(portfolio));
  writeFileSync(path.join(dataDir, "answer-key.json"), serialize(answerKey));
  console.log(summarize(portfolio, answerKey));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
