"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { formatAttainment, formatCurrencyM, formatMoic, formatSignedPct } from "@/lib/format";
import { sortRows, toRow, type SortDir, type SortKey } from "@/lib/table";
import type { PortfolioCompany } from "@/lib/types";
import { StatusBadge } from "./StatusBadge";

interface Column {
  key: SortKey;
  label: string;
  align: "left" | "right";
  defaultDir: SortDir;
}

const COLUMNS: Column[] = [
  { key: "name", label: "Company", align: "left", defaultDir: "asc" },
  { key: "sector", label: "Sector", align: "left", defaultDir: "asc" },
  { key: "invested", label: "Invested", align: "right", defaultDir: "desc" },
  { key: "currentValue", label: "Current value", align: "right", defaultDir: "desc" },
  { key: "moic", label: "MOIC", align: "right", defaultDir: "desc" },
  { key: "revenueLTM", label: "Revenue LTM", align: "right", defaultDir: "desc" },
  { key: "revenueVariance", label: "Rev. vs plan", align: "right", defaultDir: "asc" },
  { key: "ebitdaAttainment", label: "EBITDA attainment", align: "right", defaultDir: "asc" },
  { key: "status", label: "Status", align: "left", defaultDir: "asc" },
];

function varianceClass(v: number | null): string {
  if (v === null || Math.abs(v) < 0.0005) return "text-slate-500";
  return v > 0 ? "text-emerald-700" : "text-rose-700";
}

function attainmentClass(pct: number | null): string {
  if (pct === null) return "text-slate-500";
  if (pct < 95) return "text-rose-700";
  if (pct > 105) return "text-emerald-700";
  return "text-slate-900";
}

export function PortfolioTable({ companies }: { companies: PortfolioCompany[] }) {
  const router = useRouter();
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: "ebitdaAttainment", dir: "asc" });
  const rows = useMemo(() => sortRows(companies.map(toRow), sort.key, sort.dir), [companies, sort]);

  const onSort = (col: Column) =>
    setSort((s) =>
      s.key === col.key ? { key: col.key, dir: s.dir === "asc" ? "desc" : "asc" } : { key: col.key, dir: col.defaultDir },
    );

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm print:overflow-visible print:shadow-none">
      <div className="flex items-baseline justify-between border-b border-slate-200 px-5 py-4">
        <h2 className="text-base font-semibold text-slate-900">Portfolio companies</h2>
        <p className="text-xs text-slate-500">LTM, USD · status = EBITDA attainment vs plan (±5%)</p>
      </div>
      <div className="overflow-x-auto print:overflow-visible">
        <table className="min-w-full text-sm" data-testid="portfolio-table">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              {COLUMNS.map((col) => {
                const active = sort.key === col.key;
                return (
                  <th
                    key={col.key}
                    scope="col"
                    aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
                    className={`whitespace-nowrap px-3 py-2.5 font-medium ${col.align === "right" ? "text-right" : "text-left"}`}
                  >
                    <button
                      type="button"
                      onClick={() => onSort(col)}
                      className={`inline-flex items-center gap-1 uppercase tracking-wide hover:text-slate-900 ${active ? "text-slate-900" : ""}`}
                    >
                      {col.label}
                      <span aria-hidden className={`text-[10px] ${active ? "opacity-100" : "opacity-0"}`}>
                        {sort.dir === "asc" ? "▲" : "▼"}
                      </span>
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr
                key={r.id}
                data-company-id={r.id}
                tabIndex={0}
                onClick={() => router.push(`/company/${r.id}`)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && e.target === e.currentTarget) router.push(`/company/${r.id}`);
                }}
                className="cursor-pointer outline-none hover:bg-slate-50 focus-visible:bg-blue-50"
              >
                <td className="whitespace-nowrap px-3 py-2.5 font-medium text-slate-900">
                  <Link href={`/company/${r.id}`} className="hover:text-blue-700" onClick={(e) => e.stopPropagation()}>
                    {r.name}
                  </Link>
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-slate-600">{r.sector}</td>
                <td className="whitespace-nowrap px-3 py-2.5 text-right">{formatCurrencyM(r.invested)}</td>
                <td className="whitespace-nowrap px-3 py-2.5 text-right">{formatCurrencyM(r.currentValue)}</td>
                <td className="whitespace-nowrap px-3 py-2.5 text-right font-medium">{formatMoic(r.moic)}</td>
                <td className="whitespace-nowrap px-3 py-2.5 text-right">
                  {formatCurrencyM(r.revenueLTM)}
                  <span className="block text-xs text-slate-400">plan {formatCurrencyM(r.revenuePlanLTM)}</span>
                </td>
                <td className={`whitespace-nowrap px-3 py-2.5 text-right font-medium ${varianceClass(r.revenueVariance)}`}>
                  {formatSignedPct(r.revenueVariance)}
                </td>
                <td className={`whitespace-nowrap px-3 py-2.5 text-right font-medium ${attainmentClass(r.ebitdaAttainment)}`}>
                  {formatAttainment(r.ebitdaAttainment)}
                </td>
                <td className="whitespace-nowrap px-3 py-2.5">
                  <StatusBadge status={r.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
