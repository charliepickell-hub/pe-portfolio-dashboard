import type { Metadata } from "next";
import { Suspense } from "react";
import { Report, ReportFallback } from "@/components/Report";
import { portfolio } from "@/lib/data";

export const metadata: Metadata = { title: "Portfolio report · PE Portfolio Dashboard" };

export default function ReportPage() {
  return (
    <Suspense fallback={<ReportFallback companies={portfolio} />}>
      <Report companies={portfolio} />
    </Suspense>
  );
}
