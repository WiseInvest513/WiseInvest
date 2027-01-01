import { ArrowUpRight } from "lucide-react";
import { ProtectedContentLink } from "@/components/content-access-gate";

export function EarningsLinks() {
  return (
    <nav aria-label="WiseTicks 历史 EPS 对照" data-reading-chrome
      className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600 dark:text-slate-300">
      <span className="basis-full sm:basis-auto">其他季度的实际 EPS 与市场预期</span>
      {[
        ["美光历史 EPS", "MU"],
        ["微软历史 EPS", "MSFT"],
      ].map(([label, symbol]) => (
        <ProtectedContentLink key={symbol} href={`https://www.wise-etf.com/stocks/companies/${symbol}?tab=earnings`}
          target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-medium text-blue-700 underline underline-offset-4 dark:text-blue-300">
          {label}<ArrowUpRight size={14} aria-hidden="true" />
        </ProtectedContentLink>
      ))}
    </nav>
  );
}
