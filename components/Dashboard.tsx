"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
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
  const router = useRouter();
  const pathname = usePathname();
  const filters = useMemo(() => parseFilters(searchParams), [searchParams]);
  const onChange = (f: Filters) => {
    const q = filtersToQuery(f);
    router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
  };
  return <DashboardView companies={companies} filters={filters} onChange={onChange} />;
}

export function DashboardFallback({ companies }: { companies: PortfolioCompany[] }) {
  return <DashboardView companies={companies} filters={EMPTY_FILTERS} />;
}
