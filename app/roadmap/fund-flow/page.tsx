import { Suspense } from "react";
import type { Metadata } from "next";
import CapitalFlowMap from "@/components/CapitalFlowMap";
import { getAllArticles } from "@/lib/articles";
import { siteConfig } from "@/lib/config";
import { fundMapPath } from "@/lib/fund-flow-menu";
import styles from "../roadmap.module.css";
import { journeys } from "./network";
import FundFlow from "./fund-flow";

// Include the selected diagram and its sources in the first response for shared links.
export const dynamic = "force-dynamic";
const title = "资金周转图｜港卡、券商与交易所的资金路线";
const description = "从银行账户、券商和交易所查看收付款方向、币种、用途限制和到账核对步骤，区分机构规则、历史案例和未核实的连接。";
const url = siteConfig.url(fundMapPath);
export const metadata: Metadata = { title, description, alternates: { canonical: url }, openGraph: { title, description, url } };

export default function FundFlowPage() {
  const catalog = getAllArticles();
  const references = new Set(Object.values(journeys).flatMap(journey => journey.legs.map(leg => leg.article)));
  const titles = Object.fromEntries(catalog.filter(article => references.has(article.id)).map(article => [article.id, article.title]));
  const articles = catalog.map(({ id, categoryId }) => ({ id, categoryId }));
  return (
    <div className={styles.overview}>
      <Suspense fallback={<div className="min-h-[calc(100vh-64px)]" />}>
        <CapitalFlowMap articles={articles} fundMap={<FundFlow titles={titles} />} />
      </Suspense>
    </div>
  );
}
