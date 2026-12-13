import Link from "next/link";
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

function MacroPanel({ macro }: { macro: NonNullable<Context["macro"]> }) {
  return (
    <section className={styles.panel} id="indicators" aria-labelledby="indicator-title">
      <h2 id="indicator-title"><span data-site-tile="" data-sample-tone="blue"><ChartNoAxesCombined aria-hidden /></span>{macro.heading}</h2>
      <p>{macro.note}</p>
      {macro.prices.length > 0 && (
        <>
          {macro.prices.some(item => item.report?.monthly) && (
            <div className={styles.priceKey}>往期数据 · 各月整体指数环比</div>
          )}
          <ul className={styles.prices} aria-label="通胀指标往期记录">
            {macro.prices.map(({ code, name, note, tone, report }) => {
              const monthly = report?.monthly;
              const content = <>
                <span className={styles.code}>{code}</span>
                <span className={styles.metric}>
                  <strong>{name}</strong>
                  {monthly ? (
                    <span><time dateTime={monthly.period}>{Number(monthly.period.slice(5))} 月</time> <b>{monthly.change > 0 ? "+" : ""}{monthly.change}%</b></span>
                  ) : report && <span>{shortDate(report.date)} 日报</span>}
                  <small>{note}</small>
                </span>
                {report && <ChevronRight size={14} aria-hidden />}
              </>;
              return <li key={code} data-sample-tone={tone}>
                {report ? <Link href={getMarketDayPath(report.date)} prefetch={false} title={report.title}>{content}</Link> : <div>{content}</div>}
              </li>;
            })}
          </ul>
        </>
      )}
      {!macro.tradingHours && (
        <a className={styles.tool} href={macroHref} target="_blank" rel="noopener noreferrer">
          <span>WiseTicks 宏观数据<small>进入后选择「指标与趋势」</small></span>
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
              <a href={href} target="_blank" rel="noopener noreferrer">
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

export function DailyRelated({ priorities }: { priorities: CalendarEvent[] }) {
  const { macro, earnings, earningsFirst } = getDailyContext(priorities);
  const reports = earnings && <EarningsPanel earnings={earnings} />;
  return (
    <aside className={styles.related} aria-label="相关数据与站内解读">
      {earningsFirst && reports}
      {macro && <MacroPanel macro={macro} />}
      {!earningsFirst && reports}
    </aside>
  );
}
