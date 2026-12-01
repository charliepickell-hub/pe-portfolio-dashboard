import { latestQuarter, portfolio } from "@/lib/data";

export function DashboardHeader() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-4 px-6 py-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-600">Fund I · Portfolio monitoring</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">Portfolio performance vs. plan</h1>
        </div>
        <p className="text-sm text-slate-500" data-testid="portfolio-meta">
          {portfolio.length} companies · as of {latestQuarter}
        </p>
      </div>
    </header>
  );
}
