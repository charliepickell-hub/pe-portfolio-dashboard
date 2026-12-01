"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { applyFilters, EMPTY_FILTERS, filtersToQuery, parseFilters, type Filters } from "@/lib/filters";
import type { PortfolioCompany } from "@/lib/types";
import { ChartsRow } from "./ChartsRow";
import { FilterBar } from "./FilterBar";
import { FundSummary } from "./FundSummary";
import { PortfolioTable } from "./PortfolioTable";
import { TopMovers } from "./TopMovers";

export function DashboardView({
  companies,
  filters,
  onChange,
}: {
  companies: PortfolioCompany[];
  filters: Filters;
  onChange?: (f: Filters) => void;
}) {
  const sectors = useMemo(() => [...new Set(companies.map((c) => c.sector))].sort(), [companies]);
  const filtered = useMemo(() => applyFilters(companies, filters), [companies, filters]);
  return (
    <>
      <section aria-label="Filters" data-slot="filters">
        <FilterBar sectors={sectors} filters={filters} onChange={onChange} shown={filtered.length} total={companies.length} />
      </section>
      <section aria-label="Top movers" data-slot="top-movers">
        <TopMovers companies={filtered} />
      </section>
      <section aria-label="Fund summary" data-slot="fund-summary">
        <FundSummary companies={filtered} />
      </section>
      <section aria-label="Charts" data-slot="charts">
        <ChartsRow companies={filtered} />
      </section>
      <section aria-label="Portfolio" data-slot="portfolio-table">
        <PortfolioTable companies={filtered} />
      </section>
    </>
  );
}

/** Reads filters from the URL so a filtered view can be shared. */
export function Dashboard({ companies }: { companies: PortfolioCompany[] }) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  // Local state is the source of truth so fast typing never races the URL write.
  const [filters, setFilters] = useState<Filters>(() => parseFilters(searchParams));
  const onChange = (f: Filters) => {
    setFilters(f);
    const q = filtersToQuery(f);
    window.history.replaceState(null, "", q ? `${pathname}?${q}` : pathname);
  };
  return <DashboardView companies={companies} filters={filters} onChange={onChange} />;
}

export function DashboardFallback({ companies }: { companies: PortfolioCompany[] }) {
  return <DashboardView companies={companies} filters={EMPTY_FILTERS} />;
}
