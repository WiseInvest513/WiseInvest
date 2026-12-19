import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Building2, ChartNoAxesColumnIncreasing, ChevronRight, Newspaper } from "lucide-react";
import { getArticleRoute } from "@/lib/article-routes";
import { getHomeCryptoOverview, homeCryptoFallback } from "@/lib/home-crypto-snapshot";
import { getTicksHref, homeCompanies } from "@/lib/home-journeys";
import { HomeEtfOverview } from "./home-etf-overview";
import styles from "./home-etf-overview.module.css";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
const beijingTime = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function Time({ value }: { value: string }) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  return <time dateTime={value}>{beijingTime.format(date)}</time>;
}

function CryptoRows({ overview }: { overview: Awaited<ReturnType<typeof getHomeCryptoOverview>> }) {
  const news = overview.news[0];
  const newsHref = news ? new URL(news.href) : null;
  return (
    <section className={styles.cryptoPanel} aria-label="BTC 和 ETH 动态">
      <ul className={styles.cryptoList}>
        {overview.assets.map((asset) => (
          <li key={asset.symbol}>
            <a href={getTicksHref(`/crypto?view=analysis&asset=${asset.symbol}`)} className={styles.assetRow} data-list-lift="row">
              <span aria-hidden="true" className={styles.coin} data-symbol={asset.symbol}>{asset.symbol === "BTC" ? "₿" : "◆"}</span>
              <strong>{asset.symbol}</strong>
              <span className={styles.quoteTime}>{asset.asOf && asset.status === 'fresh' ? <Time value={asset.asOf} /> : null}</span>
              {asset.priceUsd === null ? <small className={styles.quoteEmpty}>查看行情</small> : (
                <span className={styles.quote}>
                  <b>{usd.format(asset.priceUsd)}</b>
                  {asset.changePct !== null && (
                    <small data-tone={asset.changePct >= 0 ? "green" : "red"}>
                      较前收 {asset.changePct >= 0 ? "+" : ""}{asset.changePct.toFixed(2)}%
                    </small>
                  )}
                </span>
              )}
              <ChevronRight size={14} aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
      {overview.assets.some(asset => asset.priceUsd !== null) && <p className={styles.source}>美元报价 · Yahoo Finance · 北京时间</p>}
      <a className={styles.newsLink} href={getTicksHref(newsHref ? newsHref.pathname + newsHref.search : "/crypto?view=news")}>
        <Newspaper size={16} aria-hidden="true" />
        <span>
          <strong>{news?.title ?? "查看加密快讯"}</strong>
          {news?.publishedAt ? <small>{overview.newsStatus === "fresh" ? "加密快讯" : "历史快讯"} · <Time value={news.publishedAt} /></small> : null}
        </span>
        <ArrowUpRight size={14} aria-hidden="true" />
      </a>
    </section>
  );
}

async function CurrentCryptoRows() {
  return <CryptoRows overview={await getHomeCryptoOverview()} />;
}

export function HomeCompanyResearch() {
  return (
    <section className={styles.boardSection} aria-labelledby="home-companies">
      <header className={styles.boardHeading}>
        <h2 id="home-companies"><span data-site-tile="" data-sample-tone="blue"><Building2 aria-hidden="true" /></span>企业研究</h2>
        <a className={styles.more} href={getTicksHref("/stocks?view=companies")}>
          公司总览<ArrowUpRight size={13} aria-hidden="true" />
        </a>
      </header>
      <ul className={styles.companyList}>
        {homeCompanies.map(({ name, symbol, articleId, icon }) => (
          <li key={symbol} data-list-lift="row">
            <a className={styles.companyLink} href={getTicksHref(`/stocks?view=companies&symbol=${symbol}`)} aria-label={`查看${name} ${symbol} 公司档案`}>
              <Image src={`/images/market/companies/${icon}`} width={24} height={24} alt="" unoptimized />
              <strong>{name}</strong>
              <small>{symbol}</small>
            </a>
            <a href={getTicksHref(`/hold/companies/${encodeURIComponent(symbol)}`)} className={styles.researchLink} aria-label={`查${name}的机构持仓`}>
              持仓<ArrowUpRight size={12} aria-hidden="true" />
            </a>
            <Link href={getArticleRoute({ id: articleId })} prefetch={false} className={styles.researchLink} aria-label={`读${name}研究`}>
              读研究<ChevronRight size={14} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function HomeMarketBoard() {
  return (
    <aside className={styles.boardSection} aria-labelledby="home-market">
      <header className={styles.boardHeading}>
        <h2 id="home-market"><span data-site-tile="" data-sample-tone="blue"><ChartNoAxesColumnIncreasing aria-hidden="true" /></span>关键数据</h2>
        <a className={styles.more} href={getTicksHref("/")}>WiseTicks<ArrowUpRight size={14} aria-hidden="true" /></a>
      </header>
      <div className={`${styles.board} ${styles.marketsGrid}`}>
        <HomeEtfOverview />
        <Suspense fallback={<CryptoRows overview={homeCryptoFallback} />}>
          <CurrentCryptoRows />
        </Suspense>
      </div>
    </aside>
  );
}
