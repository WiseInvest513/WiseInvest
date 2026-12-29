import { getTicksHref } from "@/lib/home-journeys";
import Link from "next/link";
import { VipBenefitsCard } from "@/components/vip-benefits-card";
import { ArrowUpRight, BookOpen, Building2, ChartNoAxesCombined, ChevronRight } from "lucide-react";
import { ArticleLinkCard, ArticleLinkCardGroup } from "@/components/article-link-card";
import { getArticleRoute, getAllArticles, toArticleListItem } from "@/lib/articles";
import type { CalendarEvent } from "@/lib/calendar-events";
import { getMarketDayPath } from "@/lib/market-calendar";
import { earningsHref, getDailyContext, macroHref, type DailyReading } from "@/lib/market-day-context";
import { shortDate } from "../../market-calendar/event-list";
import styles from "./daily.module.css";

const articles = new Map(getAllArticles().map(article => [article.id, toArticleListItem(article)]));

function Reading({ reading }: { reading: DailyReading }) {
  const item = articles.get(reading.id);
  if (!item) return null;
  const { id, categoryId, title, summary, readTime, coverImage } = item;
  const href = getArticleRoute(item) + (reading.section === undefined ? "" : "#h-" + reading.section);
  return (
    <div className={styles.reading} data-article-appearance="silver">
      <h3><BookOpen size={15} aria-hidden />{reading.label}</h3>
      <ArticleLinkCardGroup>
        <ArticleLinkCard article={{ id, categoryId, title, summary, readTime, coverImage }} href={href} />
      </ArticleLinkCardGroup>
    </div>
  );
}

type Context = ReturnType<typeof getDailyContext>;

function MacroPanel({ macro, explained }: { macro: NonNullable<Context["macro"]>; explained: boolean }) {
  const pce = macro.prices[0]?.code === "PCE";
  const prices = explained ? macro.prices.filter(price => price.report) : macro.prices;
  return (
    <section className={styles.panel} id="indicators" aria-labelledby="indicator-title">
      <h2 id="indicator-title"><span data-site-tile="" data-sample-tone="blue"><ChartNoAxesCombined aria-hidden /></span>
        {explained ? (prices.length ? "通胀数据对照" : "数据与延伸阅读") : macro.heading}
      </h2>
      {!explained && <p>{macro.note}</p>}
      {prices.length > 0 && (
        <>
          {prices.some(item => item.report?.monthly) && (
            <div className={styles.priceKey}>往期数据 · 各月整体指数环比</div>
          )}
          <ul className={styles.prices} aria-label="通胀指标往期记录">
            {prices.map(({ code, name, note, tone, report }) => {
              const monthly = report?.monthly;
              const content = <>
                <span className={styles.code}>{code}</span>
                <span className={styles.metric}>
                  <strong>{name}</strong>
                  {monthly ? (
                    <span><time dateTime={monthly.period}>{Number(monthly.period.slice(5))} 月</time> <b>{monthly.change > 0 ? "+" : ""}{monthly.change}%</b></span>
                  ) : report && <span>{shortDate(report.date)} 日报</span>}
                  {!explained && <small>{note}</small>}
                </span>
                {report && <ChevronRight size={14} aria-hidden />}
              </>;
              return <li key={code} data-sample-tone={tone}>
                {report ? <Link href={getMarketDayPath(report.date)} prefetch={false} title={report.title} data-list-lift="row">{content}</Link> : <div>{content}</div>}
              </li>;
            })}
          </ul>
        </>
      )}
      {!macro.tradingHours && (
        <a className={styles.tool} href={pce ? getTicksHref("/stocks/macro/pce") : macroHref} target="_blank" rel="noopener noreferrer">
          {pce ? <span>WiseTicks · PCE 数据<small>查看整体与核心 PCE 历史趋势</small></span>
            : <span>WiseTicks 宏观数据<small>进入后选择「指标与趋势」</small></span>}
          <ArrowUpRight size={17} aria-hidden />
        </a>
      )}
      <Reading reading={macro.reading} />
    </section>
  );
}

function EarningsPanel({ earnings }: { earnings: NonNullable<Context["earnings"]> }) {
  return (
    <section className={styles.panel} id="earnings" aria-labelledby="earnings-title">
      <h2 id="earnings-title"><span data-site-tile="" data-sample-tone="green"><Building2 aria-hidden /></span>美股财报</h2>
      {earnings.companies.length > 0 && (
        <ul className={styles.companies}>
          {earnings.companies.map(({ symbol, name, href }) => (
            <li key={symbol}>
              <a href={href} target="_blank" rel="noopener noreferrer" data-list-lift="row">
                <b>{symbol}</b><strong>{name === symbol ? "公司档案" : name}</strong>
                <span>财报拆解 <ArrowUpRight size={14} aria-hidden /></span>
              </a>
            </li>
          ))}
        </ul>
      )}
      <a className={styles.tool} href={earningsHref} target="_blank" rel="noopener noreferrer">
        <span>WiseTicks 财报周历<small>按美东日期查盘前、盘后及披露状态</small></span>
        <ArrowUpRight size={17} aria-hidden />
      </a>
      <Reading reading={earnings.reading} />
    </section>
  );
}

export function DailyRelated(props: { priorities: CalendarEvent[] } | { context: Context; explained: boolean }) {
  const { macro, earnings, earningsFirst } = "context" in props ? props.context : getDailyContext(props.priorities);
  const reports = earnings && <EarningsPanel earnings={earnings} />;
  return (
    <aside className={styles.related} aria-label="相关数据与站内解读">
      {earningsFirst && reports}
      {macro && <MacroPanel macro={macro} explained={"explained" in props && props.explained} />}
      {!earningsFirst && reports}
      {"priorities" in props && (macro || earnings) && <VipBenefitsCard source="daily-report" />}
    </aside>
  );
}
