import { Suspense } from "react";
import { Dashboard, DashboardFallback } from "@/components/Dashboard";
import { DashboardHeader } from "@/components/DashboardHeader";
import { portfolio } from "@/lib/data";

export default function Home() {
  return (
    <>
      <DashboardHeader />
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-6 py-8">
        <Suspense fallback={<DashboardFallback companies={portfolio} />}>
          <Dashboard companies={portfolio} />
        </Suspense>
      </main>
    </>
  );
}
