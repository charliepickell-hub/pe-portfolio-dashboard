"use client";

import Link from "next/link";
import { STATUS_ORDER, STATUS_STYLE } from "@/lib/status-style";
import { EMPTY_FILTERS, filtersToQuery, isFiltered, toggle, type Filters } from "@/lib/filters";

function Chip({ active, onClick, children, color }: { active: boolean; onClick?: () => void; children: React.ReactNode; color?: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      disabled={!onClick}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
        active ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-slate-400"
      }`}
    >
      {color && <span className="size-2 rounded-full" style={{ backgroundColor: color }} aria-hidden />}
      {children}
    </button>
  );
}

export function FilterBar({
  sectors,
  filters,
  onChange,
  shown,
  total,
}: {
  sectors: string[];
  filters: Filters;
  onChange?: (f: Filters) => void;
  shown: number;
  total: number;
}) {
  const set = onChange ? (patch: Partial<Filters>) => onChange({ ...filters, ...patch }) : undefined;
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm" data-testid="filter-bar">
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          aria-label="Search companies"
          placeholder="Search company or sector…"
          value={filters.q}
          onChange={(e) => set?.({ q: e.target.value })}
          className="w-64 rounded-lg border border-slate-200 px-3 py-1.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Status filter">
          {STATUS_ORDER.map((s) => (
            <Chip key={s} color={STATUS_STYLE[s].color} active={filters.statuses.includes(s)} onClick={set && (() => set({ statuses: toggle(filters.statuses, s) }))}>
              {STATUS_STYLE[s].label}
            </Chip>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-3 text-xs text-slate-500">
          <span data-testid="filter-count">
            Showing {shown} of {total}
          </span>
          {isFiltered(filters) && onChange && (
            <button type="button" onClick={() => onChange(EMPTY_FILTERS)} className="font-medium text-blue-600 hover:text-blue-800">
              Clear filters
            </button>
          )}
          <Link
            href={filtersToQuery(filters) ? `/report?${filtersToQuery(filters)}` : "/report"}
            className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700"
          >
            Generate report
          </Link>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Sector filter">
        {sectors.map((s) => (
          <Chip key={s} active={filters.sectors.includes(s)} onClick={set && (() => set({ sectors: toggle(filters.sectors, s) }))}>
            {s}
          </Chip>
        ))}
      </div>
    </div>
  );
}
