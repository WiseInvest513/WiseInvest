import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Clock3 } from "lucide-react";
import { MarketSwitch } from "../../market-switch";
import { ArticleShareButton } from "@/components/article-share-button";
import { siteConfig } from "@/lib/config";
import { getMarketDayPath, MARKET_DAILY_PATH } from "@/lib/market-calendar";
import { getDailyStories, imagePath, marketStories, noteTime, readingMinutes, stages, storyMarkdown, type MarketStory } from "@/lib/market-notes";
import { calendarEvents } from "@/lib/calendar-events";
import { StoryTags } from "../story-list";
import { previousPriceReport } from "@/lib/market-history";
import { DailyRelated } from "./related";
import { DailyBody } from "./daily-body";
import reading from "../../articles/article-reading.module.css";
import calendar from "../../market-calendar/market-calendar.module.css";
import styles from "./post.module.css";

export function postMetadata({ href, entries, lead, latest, slug }: MarketStory): Metadata {
  const url = siteConfig.url(href);
  const title = lead.title;
  const description = lead.summary;
  const images = [siteConfig.url(imagePath(slug, lead, "cover"))];
  return {
    title, description, alternates: { canonical: url }, keywords: lead.tags,
    authors: [{ name: lead.author!, url: siteConfig.url("/aboutme") }],
    openGraph: {
      type: "article", title, description, url, locale: "zh_CN", siteName: siteConfig.name,
      publishedTime: entries[0].recordedAt, modifiedTime: latest.recordedAt, authors: [lead.author!],
      section: "Daily", tags: lead.tags, images,
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export function DailyPost({ story }: { story: MarketStory }) {
  const { event, lead, latest, entries, href } = story;
  const url = siteConfig.url(href);
  const preview = entries[0].stage === "preview" && lead !== entries[0] ? entries[0] : undefined;
  const body = storyMarkdown(preview ? entries.slice(1) : entries, story.slug);
  const minutes = readingMinutes(story);
  const sources = [...new Map(entries.flatMap(n => n.sources).map(source => [source.url, source])).values()];
  const other = getDailyStories(event.date).filter(s => s !== story);
  const previous = previousPriceReport(event);
  const related = marketStories.filter(s => s !== story && s.event.date !== event.date &&
    s.lead.tags?.some(t => lead.tags?.includes(t))).slice(0,2);
  const next = calendarEvents.filter(e => e.date > event.date && e.impact === "high" && e.category === event.category)
    .sort((a,b) => a.date.localeCompare(b.date))[0];
  const schema = {
    "@context": "https://schema.org", "@type": "BlogPosting", headline: lead.title, description: lead.summary,
    mainEntityOfPage: url, url, inLanguage: "zh-CN", datePublished: entries[0].recordedAt, dateModified: latest.recordedAt,
    articleSection: "Daily", keywords: lead.tags, timeRequired: "PT" + minutes + "M",
    image: siteConfig.url(imagePath(story.slug, lead, "cover")),
    author: { "@type": "Person", name: lead.author, url: siteConfig.url("/aboutme") },
    publisher: { "@type": "Organization", name: siteConfig.name, url: siteConfig.baseUrl },
    isPartOf: { "@type": "Blog", name: "我的市场手记", url: siteConfig.url(MARKET_DAILY_PATH) },
    citation: sources.map(s => s.url),
  };
  return (
    <div className={calendar.page + " " + styles.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <MarketSwitch active="daily" nested>
        <ArticleShareButton href={href} />
      </MarketSwitch>
      <div className={styles.columns}>
        <article className={styles.article}>
          <header className={reading.header}>
            <section className={styles.topics} aria-label="手记主题"><StoryTags story={story} /></section>
            <h1 className="text-xl md:text-[27px] font-bold text-slate-900 dark:text-white mb-3">{lead.title}</h1>
            <p className="text-sm md:text-base text-slate-600 dark:text-slate-300 mb-4">{lead.summary}</p>
            <div className={styles.byline}>
              <Link href="/aboutme" rel="author">作者 <strong>{lead.author}</strong></Link>
              <time dateTime={entries[0].recordedAt}>{noteTime(entries[0], true)}</time>
              <span><Clock3 size={13} />约 {minutes} 分钟</span>
              <span>{stages[latest.stage]}</span>
            </div>
          </header>
          <div className={reading.pane + " " + styles.paper}>
            <DailyBody text={body} />
            {preview && <details className={styles.preview}>
              <summary>回看公布前的判断 · {preview.title}</summary>
              <DailyBody text={storyMarkdown([preview], story.slug)} prefix="preview-" />
            </details>}
            <footer className={styles.citations}>
              <strong>资料来源</strong>
              {sources.map(source => <a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer">
                {source.name}<ArrowUpRight size={13} />
              </a>)}
              <small>更新于 <time dateTime={latest.recordedAt}>{noteTime(latest, true)}</time> · 北京时间</small>
            </footer>
          </div>
          <div className={styles.more}>
            {other.map(s => <Link key={s.href} href={s.href}><span>同日短文</span>{s.lead.title}<ArrowRight size={16} /></Link>)}
            {previous && <Link href={getMarketDayPath(previous.date)}><span>上期对照</span>{previous.title}<ArrowRight size={16} /></Link>}
            <Link href={getMarketDayPath(event.date)}><span>当日日程</span>查看 {event.date} 的全部事件<ArrowRight size={16} /></Link>
          </div>
        </article>
        <div className={styles.rail}>
          <section className={styles.contents}>
            <h2>本篇目录</h2>
            {(preview ? entries.slice(1) : entries).flatMap(n => n.sections).map(({ heading }, index) =>
              <a key={index} href={"#h-" + index}><span>{index + 1}</span>{heading}</a>
            )}
          </section>
          <DailyRelated priorities={[event]} />
          <section className={styles.follow}>
            <h2>继续追踪</h2>
            {[...related, ...other.slice(0,1)].map(s =>
              <Link key={s.href} href={s.href}><small>{s.event.date === event.date ? "同日手记" : "同主题手记"} · {s.event.date}</small>{s.lead.title}</Link>
            )}
            {next && <Link href={getMarketDayPath(next.date)}><small>下一项{next.category} · {next.date} {next.time}</small>{next.title}</Link>}
            <Link href={getMarketDayPath(event.date)}>查看当天完整日程 <ArrowRight size={15} /></Link>
          </section>
        </div>
      </div>
    </div>
  );
}
