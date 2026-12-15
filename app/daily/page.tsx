import type { Metadata } from "next";
import Link from "next/link";
import { VipBenefitsCard } from "@/components/vip-benefits-card";
import { LearningLinks } from "@/components/learning-links";
import { marketSearchSubject, searchLearningLinks } from "@/lib/learning-links";
import { searchQuestions } from "@/lib/question-directory";
import { ArrowRight, ChevronRight, X } from "lucide-react";
import { directory, sections, queryString, type DailyParams } from "@/lib/daily-directory";
import { Filters } from "./filters";
import { MarketSwitch } from "../market-switch";
import { calendarEvents, getBeijingTodayKey } from "@/lib/calendar-events";
import { getMarketDayPath, MARKET_CALENDAR_PATH, MARKET_DAILY_PATH } from "@/lib/market-calendar";
import { marketStories } from "@/lib/market-notes";
import { StoryCard } from "./story-list";
import { archivedReleases } from "@/lib/market-releases";
import { siteConfig } from "@/lib/config";
import calendar from "../market-calendar/market-calendar.module.css";
import styles from "./notes.module.css";

const title = "我的市场手记｜美股财报、美国通胀数据与市场反应";
const description = "WiseInvest 市场手记，跟踪美股财报、宏观数据和货币政策。查看公布前的判断、公布后的数据与市场反应。";
const url = siteConfig.url(MARKET_DAILY_PATH);
export const revalidate = 900;
export const metadata: Metadata = {
  title, description, alternates: { canonical: url },
  openGraph: { type: "website", title, description, url, locale: "zh_CN", siteName: siteConfig.name },
};

export default async function DailyIndex({ searchParams }: { searchParams: Promise<DailyParams> }) {
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 80) : "";
  const match = query ? searchQuestions(query) : undefined;
  const { posts: recent, history, filters, months, counts, total, pages } = directory(marketStories, archivedReleases, params, marketSearchSubject(match?.exact));
  const linked = query || filters.tag ? searchLearningLinks(query || filters.tag, match).filter(link =>
    link.kind === "question" || link.kind === "guide" || (link.kind === "day" && !total && !filters.month && filters.category === "all")) : [];
  const path = (patch: Partial<typeof filters>) => MARKET_DAILY_PATH + queryString({ ...filters, page: 1, ...patch });
  const today = getBeijingTodayKey();
  const upcoming = calendarEvents.filter(e => e.impact === "high" && e.date > today)
    .sort((a,b) => a.date.localeCompare(b.date)).slice(0, 5);
  const schema = {
    "@context": "https://schema.org", "@type": "CollectionPage", name: title, description, url, inLanguage: "zh-CN",
    mainEntity: { "@type": "ItemList", itemListElement: recent.map(({ lead, href }, index) => ({
      "@type": "ListItem", position: index + 1, name: lead.title, url: siteConfig.url(href),
    })) },
  };
  return (
    <div className={calendar.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <header className={calendar.header}>
        <div>
          <h1 className="sr-only">我的市场手记</h1>
          <MarketSwitch active="daily" />
        </div>
        <Filters filters={filters} months={months} />
      </header>
      <div className={styles.columns}>
        <div className={styles.stack}>
          <nav className={styles.categories} aria-label="按类别查看手记">
            {(Object.keys(sections) as (keyof typeof sections)[]).map(key =>
              <Link key={key} href={path({category:key,tag:""})}
                aria-current={filters.category === key ? "page" : undefined}>{sections[key]} {counts.all > 0 && <span>{counts[key]}</span>}</Link>
            )}
          </nav>
          {Boolean(filters.q || filters.tag || filters.month || filters.category !== "all") && <div className={styles.filter}>
            <span role="status">{!total && linked.length ? "暂无匹配手记，可先查看相关内容" : `找到 ${total} 条记录`}</span>
            {filters.tag && <Link href={path({tag:""})}>{filters.tag} <X size={13} aria-label="移除标签" /></Link>}
            <Link href={MARKET_DAILY_PATH}>清空筛选</Link>
          </div>}
          <LearningLinks links={linked} />
          {recent.map(story => <StoryCard key={story.href} story={story} full query={queryString(filters)} />)}
          {!total && !linked.length && <div className={styles.empty}>
            <h2>没有匹配的手记</h2><p>试试股票代码、公司简称或其他月份。</p>
            <Link href={MARKET_DAILY_PATH}>查看全部手记 <ArrowRight aria-hidden size={15} /></Link>
          </div>}
          {!history.length && pages > 1 && <Pages />}
        </div>
        {!!history.length && <section className={styles.list} id="archive">
            <h2>往期日报</h2>
            {history.map(item => (
              <Link key={item.url} href={getMarketDayPath(item.date)} prefetch={false} data-list-lift="row"><time dateTime={item.date}>{item.date}</time>{item.title}<ChevronRight size={15} /></Link>
            ))}
            {pages > 1 && <Pages />}
          </section>}
        <div className={styles.rail}>
          <aside className={styles.stack}>
            <section className={styles.list}>
              <h2>接下来关注</h2>
              <p className={calendar.muted}>明日起的重点日程 · 北京时间</p>
              {upcoming.map(event => (
                <Link key={event.id} data-kind={event.category} href={getMarketDayPath(event.date)} prefetch={false} data-list-lift="row">
                  <div>
                    <time dateTime={event.date}>{event.date.slice(5)} · {event.time}</time>
                    <strong>{event.title}</strong>
                  </div>
                  <ChevronRight size={15} />
                </Link>
              ))}
              {!upcoming.length && <p className={styles.intro}>后续重点日程待更新。</p>}
              <Link href={MARKET_CALENDAR_PATH + "#calendar-agenda"} className={calendar.link}>本周完整安排 <ArrowRight size={15} /></Link>
            </section>
            <section className={styles.list}>
              <h2>按主题回看</h2>
              <p className={styles.intro}>想知道这次的数字变了多少？按 CPI、PPI、PCE、美联储和财报查阅过去的公布记录。</p>
              <Link href={MARKET_CALENDAR_PATH + "#market-history"} className={calendar.link}>打开历史回顾 <ArrowRight size={15} /></Link>
            </section>
          </aside>
          {recent.length + history.length >= 2 && !filters.q && !filters.tag && !filters.month && filters.category === "all" &&
            <VipBenefitsCard source="daily" />}
        </div>
      </div>
    </div>
  );

  function Pages() {
    const {page} = filters;
    return <nav aria-label="手记分页" className={styles.pages}>
      {page > 1 && <Link rel="prev" href={path({page:page-1})}>上一页</Link>}
      <span>第 {page} / {pages} 页</span>
      {page < pages && <Link rel="next" href={path({page:page+1})}>下一页</Link>}
    </nav>;
  }
}
