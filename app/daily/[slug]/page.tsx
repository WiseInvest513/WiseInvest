import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, ChevronLeft, ChevronRight, Newspaper, Star } from "lucide-react";
import { getBeijingTodayKey, getEventMarketImpact } from "@/lib/calendar-events";
import { siteConfig } from "@/lib/config";
import {
  getDayPriorities, getMarketCalendarWeekPath, getMarketCalendarWeekStart, getMarketDayEvents,
  getMarketDayPath, getMarketDayForSlug, getMarketDaySlug, getMarketEventLabel, marketDays, MARKET_CALENDAR_PATH, MARKET_DAILY_PATH,
} from "@/lib/market-calendar";
import { archivedReleases } from "@/lib/market-releases";
import { getDailyStories, getStoryBySlug, marketStories } from "@/lib/market-notes";
import { indicatorSlug } from "@/lib/market-subjects";
import { questionTopics } from "@/lib/question-topics";
import { DailyPost, postMetadata } from "./post";
import { MarketSwitch } from "../../market-switch";
import { comparisonFor, pceBrief } from "@/lib/market-comparison";
import { ReleaseComparison } from "../release-comparison";
import { NoteSection } from "../note-section";
import { previousPriceReport } from "@/lib/market-history";
import { EventList, shortDate, weekday } from "../../market-calendar/event-list";
import calendarStyles from "../../market-calendar/market-calendar.module.css";
import { DailyRelated } from "./related";
import styles from "./daily.module.css";

type Props = { params: Promise<{ slug: string }> };

export const revalidate = 900;
export const dynamicParams = false;

export function generateStaticParams() {
  return [...marketDays.map(date => ({ slug: getMarketDaySlug(date) })), ...marketStories.map(({ slug }) => ({ slug }))];
}

function getBrief(slug: string) {
  const date = getMarketDayForSlug(slug);
  if (!date) notFound();
  const events = getMarketDayEvents(date);
  const priorities = getDayPriorities(events);
  const lead = priorities[0];
  const releases = archivedReleases.filter(item => item.date === date);
  const stories = getDailyStories(date);
  const topics = priorities.slice(0, 2).map(event => {
    if (event.category !== "美股财报") return event.title;
    const type = event.title.includes("电话会") ? "业绩电话会" : "财报";
    return getMarketEventLabel(event) + type;
  });
  const label = date.replace("-", "年").replace("-", "月") + "日";
  const pce = pceBrief(events);
  const headline = pce?.headline ?? (stories.length ? stories.map(({ event, lead }) =>
    (event.category === "美股财报" ? getMarketEventLabel(event) + "财报" : event.title) +
    (lead.stage === "preview" ? "前瞻" : "解读")
  ).join("、") : releases.length ? releases.map(item => item.title).join("，") : topics.join("、"));
  const title = headline + "｜" + label + "市场日报";
  const description = pce?.description ?? stories[0]?.lead.summary ?? releases[0]?.summary ?? `${label}重点关注${headline}。当日共收录${events.length}项市场日程。${lead.description}`;
  return { date, events, priorities, stories, releases, label, title, headline, description };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const story = getStoryBySlug(slug);
  if (story) return postMetadata(story);
  const { date, title, description } = getBrief(slug);
  const url = siteConfig.url(getMarketDayPath(date));
  return {
    title, description, alternates: { canonical: url },
    openGraph: { type: "website", title, description, url, locale: "zh_CN", siteName: siteConfig.name },
  };
}

export default async function MarketDaily({ params }: Props) {
  const { slug } = await params;
  const post = getStoryBySlug(slug);
  if (post) return <DailyPost story={post} />;
  const { date, events, priorities, stories, releases, label, title, headline, description } = getBrief(slug);
  const focus = priorities.slice(0, 3).filter(e => !stories.some(s => s.event.id === e.id));
  const today = getBeijingTodayKey();
  const position = marketDays.indexOf(date);
  const older = marketDays[position + 1];
  const newer = marketDays[position - 1];
  const high = events.filter(event => event.impact === "high").length;
  const hasMacro = events.some(event => event.category !== "美股财报");
  const hasEarnings = events.some(event => event.category === "美股财报");
  const subjects = new Set(events.map(indicatorSlug));
  const questions = questionTopics.filter(topic => subjects.has(topic.slug));
  const url = siteConfig.url(getMarketDayPath(date));
  const schema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: title, url, description, inLanguage: "zh-CN",
    isPartOf: { "@type": "CollectionPage", name: "我的市场手记", url: siteConfig.url(MARKET_DAILY_PATH) },
    dateModified: stories[0]?.latest.recordedAt,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: events.length,
      itemListElement: events.map((event, index) => ({
        "@type": "ListItem", position: index + 1, name: event.title, description: event.description,
      })),
    },
    citation: [...new Set([...releases.map(r => r.url), ...stories.flatMap(s => s.entries.flatMap(n => n.sources.map(source => source.url)))])],
  };
  return (
    <article className={calendarStyles.page + " " + styles.daily}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <MarketSwitch active="daily" nested>
        <Link className={calendarStyles.link} href={getMarketCalendarWeekPath(getMarketCalendarWeekStart(date))}>所在周历<ChevronRight size={15} /></Link>
      </MarketSwitch>
      <div className={styles.columns}>
        <div className={styles.story}>
          <header className={styles.masthead}>
            <div className={styles.dateline}>
              <Newspaper size={18} aria-hidden /> 市场日报 <span>·</span> <time dateTime={date}>{label} {weekday(date)}</time>
            </div>
            <h1 style={subjects.has("pce") ? { display: "block", textWrap: "balance" } : undefined}>
              {headline.split(/(核心 PCE|Q[1-4] GDP)/).map((part, i) => i % 2
                ? <span key={i} style={{ display: "inline", whiteSpace: "nowrap" }}>{part}</span> : part)}
            </h1>
            <div className={styles.meta}>
              {date < today ? "历史记录" : date === today ? "今日关注" : "日程前瞻"} · 北京时间 · 共 {events.length} 项
              {high > 0 && <span><Star size={13} fill="currentColor" aria-hidden />{high} 项重点</span>}
            </div>
            <nav className={styles.shortcuts} aria-label="日报导览">
              {stories.map(({ event, href, lead }) => {
                const metric = subjects.has("pce") && comparisonFor(event)?.metric;
                const topic = metric === "pce" || metric === "gdp"
                  ? metric.toUpperCase() + (lead.stage === "preview" ? " 前瞻" : " 解读")
                  : getMarketEventLabel(event) + "短文";
                return <Link key={href} href={href} aria-label={topic + " · " + lead.title}>{topic} <ChevronRight size={13} /></Link>;
              })}
              {questions.map(({ slug, name }) => <Link key={slug} href={"/questions/" + slug} prefetch={false}>
                {name} 问答 <ChevronRight size={13} aria-hidden />
              </Link>)}
              {hasMacro && <a href="#indicators">数据解读 <ChevronRight size={13} /></a>}
              {hasEarnings && <a href="#earnings">财报研究 <ChevronRight size={13} /></a>}
              {events.length > 3 && <a href="#schedule">完整日程 <ChevronRight size={13} /></a>}
            </nav>
          </header>
          <ReleaseComparison events={events} />
          {stories.map(story => <NoteSection key={story.event.id} story={story} />)}
          {releases.length > 0 && (
            <section className={styles.releases}>
              <h2>公布结果</h2>
              {releases.map(item => (
                <div key={item.url}>
                  <h3>{item.title}</h3>
                  <p>{item.summary}</p>
                  <p>{item.detail}</p>
                  <a href={item.url}>{item.source}原文 <ArrowUpRight size={14} /></a>
                </div>
              ))}
            </section>
          )}
          {focus.length > 0 && <section className={styles.focus}>
            <h2>{date < today ? "当天关注了什么" : "值得关注的细节"}</h2>
            {focus.map(event => {
              const previous = previousPriceReport(event);
              return (
                <div key={event.id} data-kind={event.category}>
                  <div className={styles.eventMeta}>
                    <span>{event.time}</span>{event.category}
                    {event.impact === "high" && <strong>重点</strong>}
                  </div>
                  <h3>{event.title}</h3>
                  <p>{event.description}</p>
                  {events.length === 1 && <p>{getEventMarketImpact(event)}</p>}
                  {previous && (
                    <Link href={getMarketDayPath(previous.date)}>
                      往期对照 · {previous.title} <ChevronRight size={14} />
                    </Link>
                  )}
                </div>
              );
            })}
          </section>}
          {events.length > 3 && (
            <section id="schedule" className={styles.schedule}>
              <h2>完整日程 <small>共 {events.length} 项</small></h2>
              <EventList events={events} />
            </section>
          )}
          <p className={calendarStyles.muted}>日程来自 Wise Invest 市场日历。盘前、盘后按美股交易时段标注，历史关注点保留当时的观察角度。</p>
          <nav className={styles.adjacent} aria-label="相邻日报">
            {older && <Link href={getMarketDayPath(older)}><ChevronLeft size={15} />{shortDate(older)} 上一期</Link>}
            <Link href={MARKET_CALENDAR_PATH + "#market-history"}>历史回顾</Link>
            {newer && <Link href={getMarketDayPath(newer)}>下一期 {shortDate(newer)}<ChevronRight size={15} /></Link>}
          </nav>
        </div>
        <DailyRelated priorities={priorities} />
      </div>
    </article>
  );
}
