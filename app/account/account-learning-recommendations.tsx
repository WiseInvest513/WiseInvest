"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Building2, Sparkles } from "lucide-react";
import type { ReadingSeries, SavedContent } from "@/lib/account-reading";
import type { LearningInsightArticle, LearningInsightCategory } from "@/lib/account-learning-insights";
import {
  buildInterestRecommendations,
  summarizeAccountInterests,
  type InterestRecommendation,
  type InterestRecommendations,
  type InterestSummary,
} from "@/lib/account-interest-recommendations";
import { getArticleListCover } from "@/lib/article-covers";
import type { AccountPreviewData } from "./account-model";
import styles from "./account-favorites.module.css";

type InterestResult = { summary: InterestSummary; recommendations: InterestRecommendations };

export function useAccountInterests({ catalog, articleIndex, categories, preview, previewFavorites, reload, enabled = true }: {
  catalog: ReadingSeries[];
  articleIndex: LearningInsightArticle[];
  categories: LearningInsightCategory[];
  preview?: AccountPreviewData;
  previewFavorites?: SavedContent[];
  reload: number;
  enabled?: boolean;
}) {
  const [insights, setInsights] = useState<InterestResult | null>(null);
  const [error, setError] = useState("");
  const [readingRevision, setReadingRevision] = useState(0);
  const [referenceTime] = useState(() => new Date());
  const interestCatalog = useMemo(() => ({
    articles: articleIndex.map(article => ({ ...article, cover: getArticleListCover(article.id) })),
    categories,
    series: catalog,
  }), [articleIndex, categories, catalog]);
  const previewInsights = useMemo(() => {
    if (!preview || !enabled) return null;
    const summary = summarizeAccountInterests({
      ...interestCatalog, records: preview.records, favorites: previewFavorites ?? preview.favorites, now: referenceTime,
    });
    return { summary, recommendations: buildInterestRecommendations(summary, interestCatalog) };
  }, [enabled, interestCatalog, preview, previewFavorites, referenceTime]);
  const neutralRecommendations = useMemo(() => {
    const summary = summarizeAccountInterests({ ...interestCatalog, records: [], favorites: [], now: referenceTime });
    return buildInterestRecommendations(summary, interestCatalog);
  }, [interestCatalog, referenceTime]);

  useEffect(() => {
    if (!enabled || preview) return;
    const refresh = () => setReadingRevision(value => value + 1);
    window.addEventListener("wise-reading-progress-changed", refresh);
    return () => window.removeEventListener("wise-reading-progress-changed", refresh);
  }, [enabled, preview]);

  useEffect(() => {
    if (!enabled || preview) return;
    const controller = new AbortController();
    setError("");
    async function read() {
      try {
        const response = await fetch("/api/account/favorite-insights", { cache: "no-store", signal: controller.signal });
        const data = await response.json();
        if (!response.ok || !data.ok) {
          throw new Error(response.status === 401 ? "登录已失效，请重新登录。" : data.message || "偏好记录暂时无法加载。");
        }
        if (!controller.signal.aborted) setInsights(data);
      } catch (error) {
        if (!controller.signal.aborted) setError(error instanceof Error ? error.message : "偏好记录暂时无法加载。");
      }
    }
    void read();
    return () => controller.abort();
  }, [enabled, preview, readingRevision, reload]);

  const shown = error ? null : previewInsights ?? insights;
  return { summary: shown?.summary ?? null, recommendations: shown?.recommendations ?? neutralRecommendations, error };
}

const topics = [
  { id: "general", title: "继续探索" },
  { id: "etf", title: "ETF 学习" },
  { id: "us-stocks", title: "美股学习" },
  { id: "crypto", title: "加密学习" },
] as const;
type Topic = (typeof topics)[number]["id"];
type AccountStatus = "opened" | "unopened";
const accountOptions: readonly AccountStatus[] = ["opened", "unopened"];
const topicAccount = {
  etf: { question: "你已经开通银河证券账户了吗？", opened: "已开户", unopened: "未开户" },
  "us-stocks": { question: "你已有可用于美股交易的券商账户了吗？", opened: "已开户", unopened: "未开户" },
  crypto: { question: "你已经有加密货币交易所账户吗？", opened: "已有交易所账户", unopened: "还没有账户" },
} as const;

function RecommendationLinks({ items }: { items: InterestRecommendation[] }) {
  if (!items.length) return null;
  return <div className={styles.recommendationLinks}>{items.map(item => <Link href={item.href} key={item.id}
    className={styles.recommendationLink} prefetch={false} data-list-lift="row">
    {item.cover ? <Image src={item.cover} width={120} height={68} sizes="(max-width: 600px) 88px, 120px" alt="" />
      : item.kind === "platform" ? <span className={styles.platformIcon}><Building2 size={19} aria-hidden="true" /></span> : null}
    <span><small>{item.kind === "platform" ? "产品专题" : "学习文章"}</small><strong>{item.title}</strong></span>
    <ArrowRight size={16} aria-hidden="true" />
  </Link>)}</div>;
}

function CryptoRecommendations({ account, recommendations }: {
  account: AccountStatus;
  recommendations: InterestRecommendations["crypto"];
}) {
  if (account === "opened") return <>
    <p className={styles.scenarioNote}>先确认自己账户的可用功能，再看账户安全、充值网络和第一笔现货订单如何核对。</p>
    <RecommendationLinks items={recommendations.learn} />
  </>;
  return <div className={styles.accountPaths}>
    <div><h3>先比较资格与费用</h3>
      <p className={styles.scenarioNote}>先核对居住地、身份验证要求和可用服务，再比较同一笔资金的支付、交易和提现成本。</p>
      <RecommendationLinks items={recommendations.compare} />
    </div>
    <div><h3>查看站内交易所专题</h3>
      <p className={styles.scenarioNote}>按各平台公开的服务范围和申请条件逐项核对，再决定是否适合自己的用途。</p>
      <RecommendationLinks items={recommendations.products} />
    </div>
  </div>;
}

export function LearningRecommendations({ summary, recommendations, titleId }: {
  summary: InterestSummary | null;
  recommendations: InterestRecommendations;
  titleId: string;
}) {
  const [selected, setSelected] = useState<Topic | null>(null);
  const [choice, setChoice] = useState<{ topic: Topic; status: AccountStatus } | null>(null);
  const automatic = summary?.state === "focused" ? topics.find(item => item.id === summary.primaryDomainId)?.id : null;
  const scenario = selected ?? automatic ?? "general";
  const account = choice?.topic === scenario ? choice.status : null;
  return <section className={styles.panel} aria-labelledby={titleId}>
    <div className={styles.recommendationHeader}>
      <h2 id={titleId} className={styles.panelTitle} tabIndex={-1}><Sparkles size={17} aria-hidden="true" />接着学什么</h2>
      <div className={styles.filters} role="group" aria-label="选择下一步学习主题">
        {topics.map(item => <button key={item.id} type="button" aria-pressed={scenario === item.id}
          onClick={() => { setSelected(item.id); if (scenario !== item.id) setChoice(null); }}>{item.title}</button>)}
      </div>
    </div>
    <p className={styles.recommendationReason}>
      {selected ? "你已选择学习主题，可以按自己的账户情况继续。"
        : summary?.state === "focused" ? summary.explanation
          : "可以先浏览入门教程，也可以自己选择 ETF、美股或加密学习。"}
    </p>
    {scenario === "general" ? <RecommendationLinks items={recommendations.general} /> : <>
      <fieldset className={styles.accountChoice}>
        <legend>{topicAccount[scenario].question}</legend>
        <div>{accountOptions.map(option => <label key={option}>
          <input type="radio" name={titleId + "-account"} value={option} checked={account === option}
            onChange={() => setChoice({ topic: scenario, status: option })} />{topicAccount[scenario][option]}
        </label>)}</div>
      </fieldset>
      {account === null && <p className={styles.scenarioNote}>请选择自己的账户情况，查看适合当前阶段的学习入口。</p>}
      {scenario === "crypto" && account && <CryptoRecommendations account={account} recommendations={recommendations.crypto} />}
      {scenario === "etf" && account === "opened" && <><p className={styles.scenarioNote}>已有账户，可以先学习 ETF 运作、产品与订单核对。买入图解中包含银河的实际界面。</p><RecommendationLinks items={recommendations.etf.learn} /></>}
      {scenario === "etf" && account === "unopened" && <><p className={styles.scenarioNote}>先核对本人开户资格、材料与渠道条件，再阅读银河证券教程。已有其他合适账户，也可继续学习 ETF。</p><RecommendationLinks items={recommendations.etf.account} /></>}
      {scenario === "us-stocks" && account === "opened" && <><p className={styles.scenarioNote}>已有可用账户，接着学习资金核对与第一笔订单，并在自己的账户里确认交易权限。</p><RecommendationLinks items={recommendations.usStocks.learn} /></>}
      {scenario === "us-stocks" && account === "unopened" && <div className={styles.accountPaths}>
        <div><h3>先比较资格与账户需求</h3><p className={styles.scenarioNote}>从真实居住地、身份证明、资金路径与费用开始选择券商。</p><RecommendationLinks items={recommendations.usStocks.compare} /></div>
        <div><h3>条件符合后，再看开户教程</h3><p className={styles.scenarioNote}>以 IBKR 为例，先核对居住地、证件、地址证明与申请实体。</p><RecommendationLinks items={recommendations.usStocks.conditional} /></div>
      </div>}
    </>}
  </section>;
}
