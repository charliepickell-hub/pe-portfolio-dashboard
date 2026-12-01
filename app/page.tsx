import { ChartsRow } from "@/components/ChartsRow";
import { DashboardHeader } from "@/components/DashboardHeader";
import { FundSummary } from "@/components/FundSummary";
import { PortfolioTable } from "@/components/PortfolioTable";
import { portfolio } from "@/lib/data";

export default function Home() {
  return (
    <>
      <DashboardHeader />
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-6 py-8">
        <section aria-label="Fund summary" data-slot="fund-summary">
          <FundSummary companies={portfolio} />
        </section>
        <section aria-label="Charts" data-slot="charts">
          <ChartsRow companies={portfolio} />
        </section>
        <section aria-label="Portfolio" data-slot="portfolio-table">
          <PortfolioTable companies={portfolio} />
        </section>
      </main>
    </>
  );
}
