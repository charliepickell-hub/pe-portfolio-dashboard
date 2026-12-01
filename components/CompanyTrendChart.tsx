"use client";

import { useState } from "react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatCurrencyM, formatSignedPct } from "@/lib/format";
import { varianceToPlan } from "@/lib/metrics";
import type { QuarterlyFinancials } from "@/lib/types";

type Metric = "revenue" | "ebitda";
const LABEL: Record<Metric, string> = { revenue: "Revenue", ebitda: "EBITDA" };

export function CompanyTrendChart({ quarters }: { quarters: QuarterlyFinancials[] }) {
  const [metric, setMetric] = useState<Metric>("ebitda");
  const data = quarters.map((q) => ({
    quarter: q.quarter,
    actual: metric === "revenue" ? q.revenueActual : q.ebitdaActual,
    plan: metric === "revenue" ? q.revenuePlan : q.ebitdaPlan,
  }));

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" data-testid="trend-chart" data-metric={metric}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Quarterly actual vs plan</h2>
          <p className="text-xs text-slate-500">{LABEL[metric]}, USD millions</p>
        </div>
        <div role="group" aria-label="Metric" className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-medium">
          {(Object.keys(LABEL) as Metric[]).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={metric === m}
              onClick={() => setMetric(m)}
              className={`rounded-md px-3 py-1.5 ${metric === m ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"}`}
            >
              {LABEL[m]}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-4 h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="#e2e8f0" vertical={false} />
            <XAxis dataKey="quarter" tick={{ fontSize: 11, fill: "#64748b" }} />
            <YAxis tickFormatter={(v: number) => formatCurrencyM(v)} tick={{ fontSize: 11, fill: "#64748b" }} width={64} domain={["auto", "auto"]} />
            <Tooltip
              content={({ active, payload, label }) => {
                const d = active && payload?.[0]?.payload;
                return d ? (
                  <div className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
                    <p className="font-medium">{label}</p>
                    <p>Actual {formatCurrencyM(d.actual)} · Plan {formatCurrencyM(d.plan)}</p>
                    <p>Variance {formatSignedPct(varianceToPlan(d.actual, d.plan))}</p>
                  </div>
                ) : null;
              }}
            />
            <Legend iconType="plainline" wrapperStyle={{ fontSize: 12 }} />
            <Line type="monotone" dataKey="plan" name="Plan" stroke="#94a3b8" strokeDasharray="5 4" strokeWidth={2} dot={false} isAnimationActive={false} />
            <Line type="monotone" dataKey="actual" name="Actual" stroke="#1e3a8a" strokeWidth={2.5} dot={{ r: 3 }} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
