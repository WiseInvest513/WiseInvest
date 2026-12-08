import { Suspense } from "react";
import { getTicksHref } from "@/lib/home-journeys";
import { getHomeEtfOverview, homeEtfFallback } from "@/lib/home-etf-snapshot";
import { HomeEtfTable } from "./home-etf-table";

function EtfPanels({ overview }: { overview: Awaited<ReturnType<typeof getHomeEtfOverview>> }) {
  const linkRows = (kind: "funds" | "etfs") => overview[kind].map(({ href, code, name, value, tone, date, navDate, historical }) => ({
    code, name, value, tone, date, navDate, historical, href: getTicksHref(new URL(href).pathname),
  }));

  return (
    <HomeEtfTable
      funds={linkRows("funds")}
      etfs={linkRows("etfs")}
      groups={overview.groups}
      quotaHref={getTicksHref("/today/qdii-limits")}
      premiumHref={getTicksHref("/etf?sort=premium&direction=desc")}
    />
  );
}

async function CurrentEtfPanels() {
  return <EtfPanels overview={await getHomeEtfOverview()} />;
}

export function HomeEtfOverview() {
  return (
    <Suspense fallback={<EtfPanels overview={homeEtfFallback} />}>
      <CurrentEtfPanels />
    </Suspense>
  );
}
