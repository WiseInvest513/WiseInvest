import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";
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
const description = "Wise 的 Daily 短文。每篇聊一件市场大事，从财报和经济数据出发，跟进市场反应，回看当时的判断。";
const url = siteConfig.url(MARKET_DAILY_PATH);
export const revalidate = 900;
export const metadata: Metadata = {
  title, description, alternates: { canonical: url },
  openGraph: { type: "website", title, description, url, locale: "zh_CN", siteName: siteConfig.name },
};

export default async function DailyIndex({ searchParams }: { searchParams: Promise<{ tag?: string }> }) {
  const { tag } = await searchParams;
  const active = marketStories.some(s => tag && s.lead.tags?.includes(tag)) ? tag : undefined;
  const today = getBeijingTodayKey();
  const upcoming = calendarEvents.filter(e => e.impact === "high" && e.date > today)
    .sort((a,b) => a.date.localeCompare(b.date)).slice(0, 5);
  const filtered = active ? marketStories.filter(s => s.lead.tags?.includes(active)) : marketStories;
  const recent = filtered.slice(0, 12);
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
          <p className={styles.intro}>{description}</p>
        </div>
      </header>
      <div className={styles.columns}>
        <div className={styles.stack}>
          {active && <div className={styles.filter}>
            <strong>{active} · {filtered.length} 篇</strong>
            <Link href={MARKET_DAILY_PATH} className={calendar.link}>查看全部手记 <ArrowRight size={15} /></Link>
          </div>}
          {recent.map(story => <StoryCard key={story.href} story={story} full />)}
        </div>
        {(!active || filtered.length > recent.length) && <section className={styles.list} id="archive">
            <h2>往期手记与日报</h2>
            {filtered.slice(recent.length).map(({ event, href, lead }) => (
              <Link key={event.id} href={href} prefetch={false}><time dateTime={event.date}>{event.date}</time>{lead.title}<ChevronRight size={15} /></Link>
            ))}
            {!active && archivedReleases.map(item => (
              <Link key={item.url} href={getMarketDayPath(item.date)} prefetch={false}><time dateTime={item.date}>{item.date}</time>{item.title}<ChevronRight size={15} /></Link>
            ))}
          </section>}
        <aside className={styles.stack}>
          <section className={styles.list}>
            <h2>接下来关注</h2>
            <p className={calendar.muted}>明日起的重点日程 · 北京时间</p>
            {upcoming.map(event => (
              <Link key={event.id} data-kind={event.category} href={getMarketDayPath(event.date)} prefetch={false}>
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
      </div>
    </div>
  );
}
