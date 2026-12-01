"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import { attainmentBars, growthVsMoic, SECTOR_COLORS, sectorAllocation } from "@/lib/charts";
import { formatAttainment, formatCurrencyM, formatMoic, formatPct, formatSignedPct } from "@/lib/format";
import { STATUS_ORDER, STATUS_STYLE } from "@/lib/status-style";
import type { PortfolioCompany } from "@/lib/types";

function ChartCard({ title, subtitle, testId, children }: { title: string; subtitle: string; testId: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm" data-testid={testId}>
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      <p className="text-xs text-slate-500">{subtitle}</p>
      <div className="mt-3 h-64">{children}</div>
    </div>
  );
}

function TooltipBox({ children }: { children: React.ReactNode }) {
  return <div className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">{children}</div>;
}

export function ChartsRow({ companies }: { companies: PortfolioCompany[] }) {
  const sectors = sectorAllocation(companies);
  const bars = attainmentBars(companies);
  const points = growthVsMoic(companies);
  const barMax = Math.max(150, Math.ceil(Math.max(0, ...bars.map((b) => b.attainment)) / 50) * 50);
  const barTicks = Array.from({ length: barMax / 50 + 1 }, (_, i) => i * 50);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <ChartCard testId="chart-sector" title="Sector allocation" subtitle="Share of current value">
        <div className="flex h-full items-center gap-2">
          <div className="h-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={sectors} dataKey="value" nameKey="sector" innerRadius="58%" outerRadius="88%" paddingAngle={1} isAnimationActive={false} stroke="#fff">
                  {sectors.map((s, i) => (
                    <Cell key={s.sector} fill={SECTOR_COLORS[i % SECTOR_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    const s = active && payload?.[0]?.payload;
                    return s ? (
                      <TooltipBox>
                        <p className="font-medium">{s.sector}</p>
                        <p>{formatCurrencyM(s.value)} · {formatPct(s.share)} · {s.count} cos.</p>
                      </TooltipBox>
                    ) : null;
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="w-44 space-y-1.5 text-xs">
            {sectors.map((s, i) => (
              <li key={s.sector} className="flex items-center gap-2">
                <span className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: SECTOR_COLORS[i % SECTOR_COLORS.length] }} />
                <span className="flex-1 truncate text-slate-600" title={s.sector}>{s.sector}</span>
                <span className="font-medium text-slate-900">{formatPct(s.share, 0)}</span>
              </li>
            ))}
          </ul>
        </div>
      </ChartCard>

      <ChartCard testId="chart-attainment" title="EBITDA attainment vs plan" subtitle="LTM, worst → best · band 95–105%">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={bars} margin={{ top: 4, right: 4, bottom: 4, left: 0 }}>
            <CartesianGrid vertical={false} stroke="#e2e8f0" />
            <XAxis dataKey="name" tick={false} axisLine={{ stroke: "#cbd5e1" }} height={8} />
            <YAxis tickFormatter={(v: number) => `${v}%`} tick={{ fontSize: 11, fill: "#64748b" }} domain={[0, barMax]} ticks={barTicks} width={44} />
            <ReferenceLine y={100} stroke="#94a3b8" strokeDasharray="4 3" />
            <ReferenceLine y={95} stroke="#cbd5e1" strokeDasharray="2 3" />
            <ReferenceLine y={105} stroke="#cbd5e1" strokeDasharray="2 3" />
            <Tooltip
              cursor={{ fill: "#f1f5f9" }}
              content={({ active, payload }) => {
                const b = active && payload?.[0]?.payload;
                return b ? (
                  <TooltipBox>
                    <p className="font-medium">{b.name}</p>
                    <p>EBITDA attainment {formatAttainment(b.attainment)}</p>
                  </TooltipBox>
                ) : null;
              }}
            />
            <Bar dataKey="attainment" isAnimationActive={false} radius={[2, 2, 0, 0]}>
              {bars.map((b) => (
                <Cell key={b.id} fill={STATUS_STYLE[b.status].color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard testId="chart-growth" title="Revenue growth vs MOIC" subtitle="LTM revenue growth YoY · bubble = current value">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 4, right: 8, bottom: 4, left: 0 }}>
            <CartesianGrid stroke="#e2e8f0" />
            <XAxis type="number" dataKey="growth" tickFormatter={(v: number) => formatPct(v, 0)} tick={{ fontSize: 11, fill: "#64748b" }} />
            <YAxis type="number" dataKey="moic" tickFormatter={(v: number) => `${v.toFixed(1)}x`} tick={{ fontSize: 11, fill: "#64748b" }} width={40} />
            <ZAxis type="number" dataKey="value" range={[40, 260]} />
            <ReferenceLine y={1} stroke="#94a3b8" strokeDasharray="4 3" />
            <Tooltip
              cursor={{ strokeDasharray: "3 3" }}
              content={({ active, payload }) => {
                const p = active && payload?.[0]?.payload;
                return p ? (
                  <TooltipBox>
                    <p className="font-medium">{p.name}</p>
                    <p>Growth {formatSignedPct(p.growth)} · MOIC {formatMoic(p.moic)}</p>
                  </TooltipBox>
                ) : null;
              }}
            />
            {STATUS_ORDER.map((st) => (
              <Scatter key={st} name={STATUS_STYLE[st].label} data={points.filter((p) => p.status === st)} fill={STATUS_STYLE[st].color} fillOpacity={0.75} isAnimationActive={false} />
            ))}
          </ScatterChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}
