import { fundSummary } from "@/lib/fund";
import { formatAttainment, formatCurrencyM, formatMoic, formatSignedPct } from "@/lib/format";
import { varianceToPlan } from "@/lib/metrics";
import { STATUS_ORDER, STATUS_STYLE } from "@/lib/status-style";
import type { PortfolioCompany } from "@/lib/types";

function Card({ label, value, detail, testId }: { label: string; value: string; detail?: React.ReactNode; testId: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" data-testid={testId}>
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900" data-kpi-value>
        {value}
      </p>
      {detail && <div className="mt-1 text-xs text-slate-500">{detail}</div>}
    </div>
  );
}

function Delta({ fraction, suffix }: { fraction: number | null; suffix: string }) {
  const tone = fraction === null || Math.abs(fraction) < 0.0005 ? "text-slate-500" : fraction > 0 ? "text-emerald-700" : "text-rose-700";
  return (
    <span>
      <span className={`font-medium ${tone}`}>{formatSignedPct(fraction)}</span> {suffix}
    </span>
  );
}

export function FundSummary({ companies }: { companies: PortfolioCompany[] }) {
  const s = fundSummary(companies);
  const revVsPlan = s.revenueAttainment === null ? null : s.revenueAttainment / 100 - 1;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
      <Card testId="kpi-invested" label="Total invested" value={formatCurrencyM(s.totalInvested)} detail={`across ${s.companyCount} companies`} />
      <Card
        testId="kpi-value"
        label="Current value"
        value={formatCurrencyM(s.totalValue)}
        detail={<Delta fraction={varianceToPlan(s.totalValue, s.totalValuationPlan)} suffix={`vs plan ${formatCurrencyM(s.totalValuationPlan)}`} />}
      />
      <Card testId="kpi-moic" label="Gross MOIC" value={formatMoic(s.grossMoic)} detail="total value ÷ total invested" />
      <Card
        testId="kpi-revenue"
        label="Revenue attainment"
        value={formatAttainment(s.revenueAttainment)}
        detail={
          <span>
            <Delta fraction={revVsPlan} suffix="vs plan" /> · EBITDA {formatAttainment(s.ebitdaAttainment)}
          </span>
        }
      />
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:col-span-2" data-testid="kpi-status">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Status vs plan</p>
        <p className="mt-2 text-lg font-semibold tracking-tight text-slate-900" data-testid="status-counts">
          {s.statusCounts["on-track"]} on track / {s.statusCounts.behind} behind / {s.statusCounts.ahead} ahead
        </p>
        <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden>
          {STATUS_ORDER.map((st) =>
            s.statusCounts[st] > 0 ? (
              <div key={st} style={{ width: `${(s.statusCounts[st] / Math.max(1, s.companyCount)) * 100}%`, backgroundColor: STATUS_STYLE[st].color }} />
            ) : null,
          )}
        </div>
        <div className="mt-2 flex gap-3 text-xs text-slate-500">
          {STATUS_ORDER.map((st) => (
            <span key={st} className="inline-flex items-center gap-1">
              <span className="size-2 rounded-full" style={{ backgroundColor: STATUS_STYLE[st].color }} />
              {STATUS_STYLE[st].label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
