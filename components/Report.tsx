"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { latestQuarter } from "@/lib/data";
import { applyFilters, EMPTY_FILTERS, filtersToQuery, isFiltered, parseFilters, type Filters } from "@/lib/filters";
import { formatAttainment, formatSignedPct } from "@/lib/format";
import { concerns, outperformers, toCsv, type ReportItem } from "@/lib/report";
import { STATUS_STYLE } from "@/lib/status-style";
import type { PortfolioCompany } from "@/lib/types";
import { FundSummary } from "./FundSummary";
import { PortfolioTable } from "./PortfolioTable";

function describeFilters(f: Filters): string {
  if (!isFiltered(f)) return "All companies";
  const parts = [];
  if (f.sectors.length) parts.push(`Sector: ${f.sectors.join(", ")}`);
  if (f.statuses.length) parts.push(`Status: ${f.statuses.map((s) => STATUS_STYLE[s].label).join(", ")}`);
  if (f.q.trim()) parts.push(`Search: “${f.q.trim()}”`);
  return parts.join(" · ");
}

function ItemList({ title, items, empty, testId }: { title: string; items: ReportItem[]; empty: string; testId: string }) {
  return (
    <section className="break-inside-avoid rounded-xl border border-slate-200 bg-white p-5 shadow-sm print:shadow-none" data-testid={testId}>
      <h2 className="text-sm font-semibold text-slate-900">
        {title} <span className="font-normal text-slate-500">({items.length})</span>
      </h2>
      {items.length === 0 ? (
        <p className="mt-2 text-sm text-slate-500">{empty}</p>
      ) : (
        <ol className="mt-3 divide-y divide-slate-100">
          {items.map((i) => (
            <li key={i.id} data-company-id={i.id} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-2 text-sm">
              <Link href={`/company/${i.id}`} className="font-medium text-slate-900 hover:text-blue-700">
                {i.name}
              </Link>
              <span className="text-xs text-slate-500">{i.sector}</span>
              <span className="ml-auto text-xs text-slate-600">
                EBITDA LTM <b className="text-slate-900">{formatAttainment(i.ebitdaAttainment)}</b> of plan · revenue{" "}
                {formatSignedPct(i.revenueVariance)} · {latestQuarter} EBITDA {formatSignedPct(i.latestEbitdaVariance)} · behind plan (· below plan in{" "}gt;5% below) in{" "}
                {i.quartersBehind} quarters
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export function ReportView({ companies, filters }: { companies: PortfolioCompany[]; filters: Filters }) {
  const filtered = useMemo(() => applyFilters(companies, filters), [companies, filters]);
  const query = filtersToQuery(filters);

  const downloadCsv = () => {
    const url = URL.createObjectURL(new Blob([toCsv(filtered)], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `portfolio-report-${latestQuarter}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-6 py-8 print:max-w-none print:px-0 print:py-0">
      <header className="flex flex-wrap items-end gap-4 border-b border-slate-200 pb-4">
        <div>
          <Link href={query ? `/?${query}` : "/"} className="text-sm font-medium text-blue-600 hover:text-blue-800 print:hidden">
            ← Dashboard
          </Link>
          <p className="mt-2 text-xs font-semibold uppercase tracking-widest text-blue-600">Fund I · Portfolio report</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">Portfolio performance vs. plan — {latestQuarter}</h1>
          <p className="mt-1 text-sm text-slate-500" data-testid="report-scope">
            {describeFilters(filters)} · {filtered.length} of {companies.length} companies
          </p>
        </div>
        <div className="ml-auto flex gap-2 print:hidden">
          <button
            type="button"
            onClick={downloadCsv}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:border-slate-400"
          >
            Download CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-700"
          >
            Print / Save PDF
          </button>
        </div>
      </header>
      <FundSummary companies={filtered} />
      <div className="grid gap-4 lg:grid-cols-2 print:grid-cols-2">
        <ItemList title="Concerns — behind plan" items={concerns(filtered)} empty="No companies behind plan." testId="report-concerns" />
        <ItemList title="Outperformers — ahead of plan" items={outperformers(filtered)} empty="No companies ahead of plan." testId="report-outperformers" />
      </div>
      <section className="break-before-page">
        <PortfolioTable companies={filtered} />
      </section>
    </main>
  );
}

export function Report({ companies }: { companies: PortfolioCompany[] }) {
  const searchParams = useSearchParams();
  const filters = useMemo(() => parseFilters(searchParams), [searchParams]);
  return <ReportView companies={companies} filters={filters} />;
}

export function ReportFallback({ companies }: { companies: PortfolioCompany[] }) {
  return <ReportView companies={companies} filters={EMPTY_FILTERS} />;
}
