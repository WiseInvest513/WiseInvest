import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { VipBenefitsCard } from "@/components/vip-benefits-card";
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Clock3, List } from "lucide-react";
import { ReturnToStories } from "./story-nav";
import { pageSize } from "@/lib/daily-directory";
import { MarketSwitch } from "../../market-switch";
import { ArticleShareButton } from "@/components/article-share-button";
import { siteConfig } from "@/lib/config";
import { getMarketDayPath, MARKET_DAILY_PATH } from "@/lib/market-calendar";
import { getDailyStories, imagePath, marketStories, noteTime, readingMinutes, stages, storyMarkdown, type MarketStory } from "@/lib/market-notes";
import { calendarEvents } from "@/lib/calendar-events";
import { StoryTags } from "../story-list";
import { previousPriceReport } from "@/lib/market-history";
import { getDailyContext } from "@/lib/market-day-context";
import { findQuestionSlug } from "@/lib/question-keywords";
import { getDailyQuestions } from "./daily-questions";
import { QuestionReader } from "./question-reader";
import { DailyRelated } from "./related";
import { ReleaseComparison } from "../release-comparison";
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

function StoryNav({ story, bottom = false }: { story: MarketStory; bottom?: boolean }) {
  const i = marketStories.indexOf(story);
  const before = marketStories[i-1], after = marketStories[i+1];
  const back = <Suspense fallback={<Link href="/daily"><List size={16} aria-hidden />全部手记</Link>}>
    <ReturnToStories slug={story.slug} page={Math.floor(i / pageSize) + 1} />
  </Suspense>;
  return (
    <nav className={bottom ? styles.adjacent : styles.pager} aria-label={bottom ? "读完后继续阅读" : "切换手记"}>
      {back}
      {!bottom && <span>{i + 1} / {marketStories.length}</span>}
      {before && <Link href={before.href} rel="prev" title={before.lead.title}>
        <span><ChevronLeft size={15} aria-hidden />上一篇</span>{bottom && <strong>{before.lead.title}</strong>}
      </Link>}
      {after && <Link href={after.href} rel="next" title={after.lead.title}>
        <span>下一篇<ChevronRight size={15} aria-hidden /></span>{bottom && <strong>{after.lead.title}</strong>}
      </Link>}
    </nav>
  );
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
  const context = getDailyContext([event]);
  const topics = getDailyQuestions(story, context.macro?.prices.filter(p => p.report).map(p => p.code) ?? []);
  const questionSlugs = new Set(topics.map(t => t.slug));
  const eventTopic = findQuestionSlug(event.title);
  const explained = !!eventTopic && questionSlugs.has(eventTopic);
  const related = marketStories.filter(s => s !== story && s.event.date !== event.date &&
    s.lead.tags?.some(t => lead.tags?.includes(t))).slice(0,2);
  const next = calendarEvents.filter(e => e.date > event.date && e.impact === "high" && e.category === event.category)
    .sort((a,b) => a.date.localeCompare(b.date))[0];
  const schema = {
    "@context": "https://schema.org", "@type": "BlogPosting", headline: lead.title, description: lead.summary,
    mainEntityOfPage: url, url, inLanguage: "zh-CN", datePublished: entries[0].recordedAt, dateModified: latest.recordedAt,
    articleSection: "Daily", keywords: lead.tags, timeRequired: "PT" + minutes + "M",
    image: siteConfig.url(imagePath(story.slug, lead, "cover")),
    author: { "@type": "Organization", name: lead.author, url: siteConfig.url("/aboutme") },
    publisher: { "@type": "Organization", name: siteConfig.name, url: siteConfig.baseUrl },
    isPartOf: { "@type": "Blog", name: "我的市场手记", url: siteConfig.url(MARKET_DAILY_PATH) },
    citation: sources.map(s => s.url),
  };
  const rail = (
    <>
      <section className={styles.contents}>
        <h2>本篇目录</h2>
        {(preview ? entries.slice(1) : entries).flatMap(n => n.sections).map(({ heading }, index) =>
          <a key={index} href={"#h-" + index} data-list-lift="row"><span>{index + 1}</span>{heading}</a>
        )}
      </section>
      <DailyRelated context={context} explained={explained} />
      <section className={styles.follow}>
        <h2>继续追踪</h2>
        {[...related, ...other.slice(0,1)].map(s =>
          <Link key={s.href} href={s.href} data-list-lift="row"><small>{s.event.date === event.date ? "同日手记" : "同主题手记"} · {s.event.date}</small>{s.lead.title}</Link>
        )}
        {next && <Link href={getMarketDayPath(next.date)} data-list-lift="row"><small>下一项{next.category} · {next.date} {next.time}</small>{next.title}</Link>}
        <Link href={getMarketDayPath(event.date)} data-list-lift="row">查看当天完整日程 <ArrowRight size={15} /></Link>
      </section>
    </>
  );
  return (
    <div className={calendar.page + " " + styles.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <MarketSwitch active="daily" nested>
        <ArticleShareButton href={href} />
      </MarketSwitch>
      <QuestionReader key={story.slug} topics={topics} rail={rail}>
        <article className={styles.article}>
          <StoryNav story={story} />
          <header className={reading.header}>
            <section className={styles.topics} aria-label="手记主题">
              <StoryTags story={story} questionSlugs={questionSlugs} />
            </section>
            <h1 className="text-xl md:text-[27px] font-bold text-slate-900 dark:text-white mb-3">{lead.title}</h1>
            <p className="text-sm md:text-base text-slate-600 dark:text-slate-300 mb-4">{lead.summary}</p>
            <div className={styles.byline}>
              <Link href="/aboutme" rel="author">作者：<strong>{lead.author}</strong></Link>
              <time dateTime={entries[0].recordedAt}>{noteTime(entries[0], true)}</time>
              <span><Clock3 size={13} />约 {minutes} 分钟</span>
              <span>{stages[latest.stage]}</span>
            </div>
          </header>
          <ReleaseComparison events={[event]} />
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
          <StoryNav story={story} bottom />
          <div className={styles.more}>
            {previous && <Link href={getMarketDayPath(previous.date)}><span>上期对照</span>{previous.title}<ArrowRight size={16} /></Link>}
            <Link href={getMarketDayPath(event.date)}><span>当日日程</span>查看 {event.date} 的全部事件<ArrowRight size={16} /></Link>
          </div>
          <VipBenefitsCard source="daily-story" />
        </article>
      </QuestionReader>
    </div>
  );
}
