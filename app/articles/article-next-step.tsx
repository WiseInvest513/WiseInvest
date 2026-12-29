"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { ArrowRight, ArrowUpRight, BookOpen, Bookmark, BookmarkCheck, Clock, Compass, Layers3, LayoutGrid } from "lucide-react";
import type { ReadingNextStep, ReadingRecommendation } from "@/lib/article-reading-recommendations";
import { getArticleRoute } from "@/lib/article-routes";
import styles from "./article-discovery.module.css";

function RecommendationMedia({ article }: { article: Pick<ReadingRecommendation, "coverImage" | "iconSrc"> }) {
  const [failedSources, setFailedSources] = useState<ReadonlySet<string>>(() => new Set());
  const cover = article.coverImage && !failedSources.has(article.coverImage) ? article.coverImage : undefined;
  const source = cover ?? (article.iconSrc && !failedSources.has(article.iconSrc) ? article.iconSrc : undefined);
  return <div className={cover ? styles.recommendationCover : styles.recommendationIcon} aria-hidden="true">
    {source ? <Image src={source} alt="" width={cover ? 640 : 64} height={cover ? 360 : 64} unoptimized
      onError={() => setFailedSources(previous => new Set([...previous, source]))} /> : <BookOpen size={28} strokeWidth={1.5} />}
  </div>;
}

/** A compact companion to the TOC, using the same recommendations as the footer. */
export function ArticleReadingSidebar({ step, links, mapHref }: {
  step: ReadingNextStep;
  links: readonly { href: string; title: string }[];
  mapHref?: (href: string) => string;
}) {
  const recommendations = [step.next, ...step.supporting].filter((article): article is ReadingRecommendation => Boolean(article)).slice(0, 2);
  if (!recommendations.length && !links.length) return null;
  return (
    <section className={styles.sidebar} aria-label="接着读什么" data-article-sidebar-recommendations data-reading-chrome>
      <h2 className={styles.sidebarTitle}><Compass size={15} aria-hidden="true" />接着读什么</h2>
      {recommendations.map(article => (
        <article className={styles.sidebarItem} key={article.id} data-list-lift="row">
          <h3 className={styles.sidebarQuestion}>{article.question}</h3>
          <p className={styles.sidebarSolution}>{article.solution}</p>
          <Link prefetch={false} href={mapHref ? mapHref(article.href) : article.href} className={styles.articleLink}>
            <span>{article.title}</span><ArrowUpRight size={12} aria-hidden="true" />
          </Link>
        </article>
      ))}
      {step.topic && <Link href={step.topic.href} className={styles.textLink}>更多「{step.topic.name}」文章<ArrowRight size={12} aria-hidden="true" /></Link>}
      {links.length > 0 && <nav className={styles.sidebarTools} aria-label="相关工具与入口">
        <h3>相关工具与入口</h3>
        {links.slice(0, 2).map(link => <Link key={link.href} href={link.href} prefetch={false} data-list-lift="row">{link.title}<ArrowUpRight size={12} aria-hidden="true" /></Link>)}
      </nav>}
    </section>
  );
}

export function ArticleNextStep({ step, mapHref, favoriteHrefs, favoriteBusy, onToggleFavorite }: {
  step: ReadingNextStep;
  mapHref?: (href: string) => string;
  favoriteHrefs: ReadonlySet<string>;
  favoriteBusy: boolean;
  onToggleFavorite: (article: ReadingRecommendation) => void;
}) {
  const resolve = (href: string) => mapHref ? mapHref(href) : href;
  const next = step.next;
  const saved = next ? favoriteHrefs.has(getArticleRoute(next)) : false;
  return (
    <section className={styles.discovery} aria-labelledby="article-next-step-heading" data-reading-chrome data-article-recommendations>
      <div className={styles.sectionHeader}>
        <h2 id="article-next-step-heading"><BookOpen size={19} aria-hidden="true" />接下来读什么</h2>
        {step.topic && <Link href={step.topic.href} className={styles.textLink}>更多「{step.topic.name}」文章<ArrowRight size={13} aria-hidden="true" /></Link>}
      </div>
      {next ? <article className={styles.featured}>
        <Link prefetch={false} data-article-next href={resolve(next.href)} className={styles.featuredLink} aria-label={`阅读：${next.title}`}>
          <RecommendationMedia key={next.id} article={next} />
          <div className={styles.recommendationCopy}>
            <span className={styles.kicker}><Compass size={14} aria-hidden="true" />{next.label}</span>
            <h3 className={styles.question}>{next.title}</h3>
            <p className={styles.solution}>{next.reason}</p>
          </div>
        </Link>
        <div className={styles.featuredFooter}>
          <span className={styles.readingTime}><Clock size={13} aria-hidden="true" />约 {next.readTime} 分钟阅读</span>
          <div className={styles.actions}>
            <button type="button" className={styles.save} aria-pressed={saved} disabled={favoriteBusy} onClick={() => onToggleFavorite(next)}>
              {saved ? <BookmarkCheck size={14} aria-hidden="true" /> : <Bookmark size={14} aria-hidden="true" />}{saved ? "已收藏" : "稍后读"}
            </button>
            <Link prefetch={false} data-article-next href={resolve(next.href)} className={styles.continue}>继续阅读<ArrowRight size={14} aria-hidden="true" /></Link>
          </div>
        </div>
      </article> : <p className={styles.solution}>回到{step.overviewHref ? "系列目录" : "文章中心"}，选择下一篇适合你的内容。</p>}
      {step.series.length > 0 && <section className={styles.seriesSection} aria-labelledby="article-related-series-heading">
        <div className={styles.sectionHeader}>
          <h3 id="article-related-series-heading"><Layers3 size={17} aria-hidden="true" />沿着系列，继续学</h3>
          <Link href="/articles?view=series" prefetch={false} className={styles.textLink}>全部系列<ArrowRight size={13} aria-hidden="true" /></Link>
        </div>
        <div className={styles.seriesGrid}>{step.series.map(series => <Link key={series.id} href={resolve(series.href)} prefetch={false} className={styles.seriesCard} aria-label={`查看系列：${series.title}`} data-list-lift="card">
          <RecommendationMedia article={series} />
          <div className={styles.recommendationCopy}>
            <span className={styles.kicker}>{series.label}</span>
            <h4 className={styles.question}>{series.title}</h4>
          </div>
          <p className={styles.solution}>{series.reason}</p>
          <span className={styles.supportFooter}><span>{series.publishedCount} 篇可读</span><span className={styles.readArticle}>查看系列<ArrowRight size={14} aria-hidden="true" /></span></span>
        </Link>)}</div>
      </section>}
      {step.supporting.length > 0 && <section className={styles.supportSection} aria-labelledby="article-supporting-heading">
        <h3 id="article-supporting-heading" className={styles.groupHeading}>按问题补充阅读</h3>
        <div className={styles.supporting}>{step.supporting.map(article => <article className={styles.support} key={article.id} data-list-lift="card">
        <Link prefetch={false} href={resolve(article.href)} className={styles.supportLink} aria-label={`阅读：${article.title}`}>
          <div className={styles.supportHeading}>
            <RecommendationMedia article={article} />
            <div className={styles.recommendationCopy}>
              <span className={styles.kicker}>{article.label}</span>
              <h4 className={styles.question}>{article.title}</h4>
            </div>
          </div>
          <p className={styles.solution}>{article.reason}</p>
          <span className={styles.supportFooter}><span className={styles.readingTime}><Clock size={13} aria-hidden="true" />约 {article.readTime} 分钟</span><span className={styles.readArticle}>阅读文章<ArrowRight size={14} aria-hidden="true" /></span></span>
        </Link>
      </article>)}</div></section>}
      {((step.overviewHref && !step.series.some(series => series.href === step.overviewHref)) || !next) && <Link href={step.overviewHref ? resolve(step.overviewHref) : "/articles"} className={styles.textLink}>
        <LayoutGrid size={14} aria-hidden="true" />{step.overviewLabel ?? "回到文章中心"}
      </Link>}
    </section>
  );
}
