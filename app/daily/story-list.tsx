import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Clock3, ListFilter, NotebookPen, Search } from "lucide-react";
import { findQuestionSlug } from "@/lib/question-keywords";
import { MARKET_DAILY_PATH, type MarketCalendarWeek } from "@/lib/market-calendar";
import { imagePath, marketStories, noteTime, readingMinutes, stages, type MarketStory } from "@/lib/market-notes";
import home from "../home-recent-articles.module.css";
import styles from "./story-list.module.css";

export function StoryTags({ story, questionSlugs }: { story: MarketStory; questionSlugs?: Set<string> }) {
  return (
    <div className={styles.tags} data-sample-tone={story.event.category === "美股财报" ? "green" : "blue"}>
      <Link href={MARKET_DAILY_PATH} className={styles.daily}>Daily</Link>
      {story.lead.tags?.map(tag => {
        const href = MARKET_DAILY_PATH + "?tag=" + encodeURIComponent(tag);
        const slug = questionSlugs && findQuestionSlug(tag);
        if (!slug || !questionSlugs?.has(slug)) return <Link key={tag} href={href} prefetch={false}>{tag}</Link>;
        const filter = "筛选「" + tag + "」手记";
        return <span key={tag}>
          <a href={"/questions/" + slug} data-question-slug={slug} aria-label={"查看问答：" + tag}>
            {tag}<Search size={12} aria-hidden />
          </a>
          <Link href={href} prefetch={false} title={filter} aria-label={filter}><ListFilter size={14} aria-hidden /></Link>
        </span>;
      })}
    </div>
  );
}

export function StoryCard({ story, full = false, query = "" }: { story: MarketStory; full?: boolean; query?: string }) {
  const { lead, latest, slug, href } = story;
  const art = lead.visual!;
  const Heading = full ? "h2" : "h3";
  return (
    <article className={styles.card} data-full={full} id={"story-" + slug} data-list-lift="card">
      <Image unoptimized src={imagePath(slug,lead,"cover")} width={640} height={360}
        alt={art.title + " · " + art.period + " · " + art.rows[0].label + " " + art.rows[0].value + art.unit} />
      <div className={styles.copy}>
        <StoryTags story={story} />
        <Heading><Link href={href + query} prefetch={false}>{lead.title}</Link></Heading>
        <p>{lead.summary}</p>
        <div className={styles.meta}>
          <b>作者：{lead.author}</b>
          <time dateTime={latest.recordedAt}>{noteTime(latest).slice(0,5).replace("-", "/")}</time>
          <span><Clock3 size={13} aria-hidden />{readingMinutes(story)} 分钟</span>
          <span>{stages[latest.stage]}</span>
          <ArrowRight size={15} aria-hidden />
        </div>
      </div>
      {full && latest !== lead && <div className={styles.update}><strong>{latest.window}</strong>{latest.summary}</div>}
    </article>
  );
}

export function StoryList({ week }: { week?: MarketCalendarWeek }) {
  const posts = week ? marketStories.filter(s => s.event.date >= week.start && s.event.date <= week.end) : marketStories.slice(0, 2);
  if (!posts.length) return null;
  return (
    <section aria-labelledby="daily-stories">
      <header className={home.sectionHeader}>
        <h2 id="daily-stories"><span data-site-tile="" data-sample-tone="blue"><NotebookPen aria-hidden /></span>市场短文 <small className={styles.label}>Daily</small></h2>
        <Link className={home.moreLink} href={MARKET_DAILY_PATH}>全部短文 <ArrowRight size={14} /></Link>
      </header>
      <div className={styles.list}>
        {posts.map(story => <StoryCard key={story.href} story={story} />)}
      </div>
    </section>
  );
}
