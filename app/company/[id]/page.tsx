import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CompanyTrendChart } from "@/components/CompanyTrendChart";
import { StatusBadge } from "@/components/StatusBadge";
import { companyDetail, quarterEndDate } from "@/lib/company";
import { getCompany, latestQuarter, portfolio } from "@/lib/data";
import { formatAttainment, formatCurrencyM, formatMoic, formatPct, formatSignedPct } from "@/lib/format";
import { companyStatus } from "@/lib/metrics";

export function generateStaticParams() {
  return portfolio.map((c) => ({ id: c.id }));
}

export async function generateMetadata({ params }: PageProps<"/company/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: `${getCompany(id)?.name ?? "Company"} · PE Portfolio Dashboard` };
}

function tone(v: number | null) {
  if (v === null || Math.abs(v) < 0.0005) return "text-slate-500";
  return v > 0 ? "text-emerald-700" : "text-rose-700";
}

function Stat({ label, value, children, testId }: { label: string; value: string; children?: React.ReactNode; testId: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" data-testid={testId}>
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">{value}</p>
      {children && <div className="mt-1 text-xs text-slate-500">{children}</div>}
    </div>
  );
}

export default async function CompanyPage({ params }: PageProps<"/company/[id]">) {
  const { id } = await params;
  const c = getCompany(id);
  if (!c) notFound();

  const d = companyDetail(c, quarterEndDate(latestQuarter));
  const progressPct = Math.min(100, Math.max(0, (d.moicProgress ?? 0) * 100));

  return (
    <>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-6 py-6">
          <Link href="/" className="text-sm font-medium text-blue-600 hover:text-blue-800">
            ← Portfolio
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{c.name}</h1>
            <StatusBadge status={companyStatus(c)} />
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {c.sector} · invested {c.investmentDate} ({d.yearsHeld.toFixed(1)} yrs held) · {formatPct(c.ownershipPct, 0)} ownership · as of {latestQuarter}
          </p>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-6 py-8">
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Valuation">
          <Stat testId="stat-valuation" label="Current valuation" value={formatCurrencyM(c.currentValuation)}>
            <span className={`font-medium ${tone(d.valuationVariance)}`}>{formatSignedPct(d.valuationVariance)}</span> vs plan {formatCurrencyM(c.valuationPlan)}
          </Stat>
          <Stat testId="stat-moic" label="MOIC vs exit target" value={`${formatMoic(d.moic)} / ${formatMoic(d.targetMOIC)}`}>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-blue-600" style={{ width: `${progressPct}%` }} />
            </div>
            <p className="mt-1.5">
              {formatPct(d.moicProgress, 0)} of target · exit {c.exitPlan.targetDate}
              {d.yearsToExit > 0 ? ` (${d.yearsToExit.toFixed(1)} yrs)` : " (past target date)"}
            </p>
          </Stat>
          <Stat testId="stat-ebitda" label="EBITDA attainment (LTM)" value={formatAttainment(d.lines[1].attainment)}>
            {formatCurrencyM(c.ebitdaLTM)} vs plan {formatCurrencyM(c.ebitdaPlanLTM)}
          </Stat>
          <Stat testId="stat-invested" label="Invested capital" value={formatCurrencyM(c.investedCapital)}>
            EBITDA behind plan in {d.ebitdaQuartersBehind} of {d.quarterCount} quarters
          </Stat>
        </section>

        <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <CompanyTrendChart quarters={c.quarterlyFinancials} />
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-900">Variance summary</h2>
            <table className="mt-3 w-full text-sm" data-testid="variance-summary">
              <thead className="text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="py-2 text-left font-medium">Metric</th>
                  <th className="py-2 text-right font-medium">Actual</th>
                  <th className="py-2 text-right font-medium">Plan</th>
                  <th className="py-2 text-right font-medium">Var.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {d.lines.map((l) => (
                  <tr key={l.label}>
                    <td className="py-2.5 text-slate-700">{l.label}</td>
                    <td className="py-2.5 text-right font-medium">{formatCurrencyM(l.actual)}</td>
                    <td className="py-2.5 text-right text-slate-500">{formatCurrencyM(l.plan)}</td>
                    <td className={`py-2.5 text-right font-medium ${tone(l.variance)}`}>{formatSignedPct(l.variance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </>
  );
}
