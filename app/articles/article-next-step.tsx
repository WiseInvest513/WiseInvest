"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, BookOpen, Bookmark, BookmarkCheck, Clock, Compass, LayoutGrid } from "lucide-react";
import type { ReadingNextStep, ReadingRecommendation } from "@/lib/article-reading-recommendations";
import { getArticleRoute } from "@/lib/article-routes";
import styles from "./article-discovery.module.css";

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
        <article className={styles.sidebarItem} key={article.id}>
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
        {links.slice(0, 2).map(link => <Link key={link.href} href={link.href} prefetch={false}>{link.title}<ArrowUpRight size={12} aria-hidden="true" /></Link>)}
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
  const articleLink = (article: ReadingRecommendation) => (
    <Link prefetch={false} href={resolve(article.href)} className={styles.articleLink}>
      <BookOpen size={14} aria-hidden="true" /><span>{article.title}</span><ArrowUpRight size={13} aria-hidden="true" />
    </Link>
  );
  return (
    <section className={styles.discovery} aria-labelledby="article-next-step-heading" data-reading-chrome data-article-recommendations>
      <div className={styles.sectionHeader}>
        <h2 id="article-next-step-heading">接下来读什么</h2>
        {step.topic && <Link href={step.topic.href} className={styles.textLink}>更多「{step.topic.name}」文章<ArrowRight size={13} aria-hidden="true" /></Link>}
      </div>
      {next ? <article className={styles.featured}>
        <p className={styles.kicker}><ArrowUpRight size={14} aria-hidden="true" />{next.label}</p>
        <h3 className={styles.question}>{next.question}</h3>
        <p className={styles.solution}>{next.solution}</p>
        {articleLink(next)}
        <div className={styles.featuredFooter}>
          <span className={styles.readingTime}><Clock size={13} aria-hidden="true" />约 {next.readTime} 分钟阅读</span>
          <div className={styles.actions}>
            <button type="button" className={styles.save} aria-pressed={saved} disabled={favoriteBusy} onClick={() => onToggleFavorite(next)}>
              {saved ? <BookmarkCheck size={14} aria-hidden="true" /> : <Bookmark size={14} aria-hidden="true" />}{saved ? "已收藏" : "稍后读"}
            </button>
            <Link prefetch={false} href={resolve(next.href)} className={styles.continue}>继续阅读<ArrowRight size={14} aria-hidden="true" /></Link>
          </div>
        </div>
      </article> : <p className={styles.solution}>回到{step.overviewHref ? "系列目录" : "文章中心"}，选择下一篇适合你的内容。</p>}
      {step.supporting.length > 0 && <div className={styles.supporting}>{step.supporting.map(article => <article className={styles.support} key={article.id}>
        <h3 className={styles.question}>{article.question}</h3>
        <p className={styles.solution}>{article.solution}</p>
        {articleLink(article)}
      </article>)}</div>}
      {(step.overviewHref || !next) && <Link href={step.overviewHref ? resolve(step.overviewHref) : "/articles"} className={styles.textLink}>
        <LayoutGrid size={14} aria-hidden="true" />{step.overviewLabel ?? "回到文章中心"}
      </Link>}
    </section>
  );
}
