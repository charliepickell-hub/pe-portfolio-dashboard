import Link from "next/link";
import { formatSignedPct } from "@/lib/format";
import { topMovers, type Mover } from "@/lib/filters";
import type { PortfolioCompany } from "@/lib/types";

function MoverList({ title, movers, tone, testId }: { title: string; movers: Mover[]; tone: string; testId: string }) {
  return (
    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2" data-testid={testId}>
      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</span>
      {movers.length === 0 && <span className="text-xs text-slate-400">None</span>}
      {movers.map((m) => (
        <Link
          key={m.id}
          href={`/company/${m.id}`}
          data-mover-id={m.id}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs hover:border-slate-400"
        >
          <span className="font-medium text-slate-800">{m.name}</span>
          <span className={`font-semibold ${tone}`}>{formatSignedPct(m.variance)}</span>
        </Link>
      ))}
    </div>
  );
}

export function TopMovers({ companies }: { companies: PortfolioCompany[] }) {
  const { gainers, decliners } = topMovers(companies);
  const quarter = (decliners[0] ?? gainers[0])?.quarter;
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-100/60 px-4 py-3 lg:flex-row lg:items-center" data-testid="top-movers">
      <span className="text-xs text-slate-500 lg:w-36">
        EBITDA vs plan
        <br />
        <span className="font-medium text-slate-700">{quarter ?? "—"}</span>
      </span>
      <MoverList title="Biggest misses" movers={decliners} tone="text-rose-700" testId="movers-negative" />
      <MoverList title="Biggest beats" movers={gainers} tone="text-emerald-700" testId="movers-positive" />
    </div>
  );
}
