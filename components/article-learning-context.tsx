"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Layers } from "lucide-react";
import type { ReadingRecord } from "@/lib/account-reading";
import { fetchAccountReadingProgress } from "@/lib/article-reading-progress-client";
import { articleUrlRegistry, getArticleRoute } from "@/lib/article-routes";
import { getProductContinuationIds } from "@/lib/article-learning-links";
import type { SeriesReadingState } from "@/lib/article-series";
import { getArticleTaxonomy, getCategoryArticles } from "@/lib/article-taxonomy";
import type { ArticleSeries } from "@/lib/article-library";
import { readNavSession, subscribeNavSession, type NavSession } from "@/lib/auth/nav-session-client";
import styles from "./article-learning-context.module.css";

type ArticleEntry = { id: string; title: string };
type ReadingLink = ArticleEntry & { href: string };
type LearningGroup = {
  type: "category" | "series";
  label: string;
  title: string;
  description: string;
  href: string;
  articles: ReadingLink[];
  continuations?: ReadingLink[];
};

function getLearningGroups(
  articleId: string,
  articles: readonly ArticleEntry[],
  seriesContext?: { series: ArticleSeries; reading: SeriesReadingState },
): LearningGroup[] {
  const published = articles.filter(({ id }) => Object.hasOwn(articleUrlRegistry, id));
  const groups: LearningGroup[] = [];
  const taxonomy = getArticleTaxonomy(articleId);

  if (taxonomy) {
    const { domain, topic } = taxonomy;
    const node = topic.standalonePage ? topic : domain;
    const entryOrder = new Map(topic.entryArticleIds.map((id, index) => [id, index]));
    const categoryArticles = getCategoryArticles(published, node.id)
      .sort((a, b) => (entryOrder.get(a.id) ?? entryOrder.size) - (entryOrder.get(b.id) ?? entryOrder.size))
      .map(({ id, title }) => ({ id, title, href: getArticleRoute({ id }) }));
    // Keep the category totals intact when a task leads to another category.
    const productPath = getProductContinuationIds(articleId);
    const continuations = productPath.flatMap(id => {
      const article = published.find(item => item.id === id);
      return article ? [{ id, title: article.title, href: getArticleRoute(article) }] : [];
    });
    if (categoryArticles.length > 0) groups.push({
      type: "category",
      label: topic.standalonePage ? domain.title : "文章分类",
      title: node.title,
      href: node.entryPath,
      description: node.description,
      articles: categoryArticles,
      continuations: productPath.length ? continuations : undefined,
    });
  }

  if (seriesContext) {
    const { series, reading } = seriesContext;
    const publishedIds = new Set(published.map(({ id }) => id));
    const chapters = new Map<string, ReadingLink>();
    for (const chapter of reading.chapters) {
      const { articleId: id, href, title } = chapter;
      if (id && href && publishedIds.has(id) && !chapters.has(id)) chapters.set(id, { id, href, title });
    }
    const seriesArticles = Array.from(chapters.values());
    const guide = published.find(({ id }) => id === series.existingArticleId);
    if (guide && reading.existingHref && !chapters.has(guide.id)) {
      seriesArticles.unshift({ id: guide.id, title: series.existingArticleTitle ?? guide.title, href: reading.existingHref });
    }
    if (seriesArticles.some(({ id }) => id === articleId)) groups.push({
      type: "series",
      label: "学习系列",
      title: series.title,
      href: reading.overviewHref,
      description: series.description,
      articles: seriesArticles,
    });
  }
  return groups;
}

function useCompletedArticles(enabled: boolean) {
  const [completed, setCompleted] = useState<ReadonlySet<string> | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let session: NavSession = null;
    let revision = 0;
    let pending: Promise<ReadingRecord[] | null> | undefined;
    const changes = new Map<string, boolean>();
    const unsubscribe = subscribeNavSession((next) => {
      if (next === session) return;
      session = next;
      const currentRevision = ++revision;
      changes.clear();
      setCompleted(null);
      if (!next) return;

      const refresh = () => {
        if (!active || revision !== currentRevision) return;
        const request = fetchAccountReadingProgress();
        pending = request;
        void request.then((records) => {
          if (!active || revision !== currentRevision || !records) return;
          const ids = new Set(records.filter((record) => record.completedAt).map((record) => record.articleId));
          changes.forEach((done, id) => done ? ids.add(id) : ids.delete(id));
          setCompleted(ids);
        }).catch(() => {}).finally(() => {
          if (pending === request) pending = undefined;
        });
      };
      // An in-flight read from the previous session must settle before using the shared request.
      if (pending) void pending.then(refresh, refresh);
      else refresh();
    });
    void readNavSession().catch(() => {});

    const onProgress = (event: Event) => {
      const record = (event as CustomEvent<ReadingRecord | undefined>).detail;
      if (!session || !record) return;
      const done = Boolean(record.completedAt);
      if (pending) changes.set(record.articleId, done);
      setCompleted((previous) => {
        if (!previous || previous.has(record.articleId) === done) return previous;
        const next = new Set(previous);
        if (done) next.add(record.articleId);
        else next.delete(record.articleId);
        return next;
      });
    };
    window.addEventListener("wise-reading-progress-changed", onProgress);
    return () => {
      active = false;
      unsubscribe();
      window.removeEventListener("wise-reading-progress-changed", onProgress);
    };
  }, [enabled]);

  return completed;
}

export function ArticleLearningContext({ articleId, articles, seriesContext }: {
  articleId: string;
  articles: readonly ArticleEntry[];
  seriesContext?: { series: ArticleSeries; reading: SeriesReadingState };
}) {
  const groups = useMemo(() => getLearningGroups(articleId, articles, seriesContext), [articleId, articles, seriesContext]);
  const completed = useCompletedArticles(groups.length > 0);
  if (!groups.length) return null;

  return (
    <section className={styles.context} aria-labelledby="article-learning-heading" data-reading-chrome data-article-learning-context>
      <h2 id="article-learning-heading" className={styles.sectionTitle}>学习进度与路线</h2>
      <div className={styles.groups} data-group-count={groups.length}>
        {groups.map((group) => {
          const isSeries = group.type === "series";
          const Icon = isSeries ? BookOpen : Layers;
          const uncompleted = group.articles.filter(({ id }) => !completed?.has(id));
          const done = group.articles.length - uncompleted.length;
          const currentIndex = group.articles.findIndex(({ id }) => id === articleId);
          const following = isSeries && group.articles.slice(currentIndex + 1).find(({ id }) => !completed?.has(id));
          const next = following || group.continuations?.find(({ id }) => !completed?.has(id))
            || ((isSeries ? completed : !group.continuations) && uncompleted.find(({ id }) => id !== articleId));
          const companion = next && !isSeries && !group.articles.some(({ id }) => id === next.id);
          return (
            <div key={group.type} className={styles.group} data-learning-group={group.type}>
              <span className={styles.icon} aria-hidden="true"><Icon size={16} /></span>
              <div className={styles.body}>
                <p className={styles.label}>{group.label}</p>
                <h3 className={styles.title}><Link href={group.href} prefetch={false}>{group.title}<ArrowRight size={13} aria-hidden="true" /></Link></h3>
                <p className={styles.description}>{group.description}</p>
                <div className={styles.meta}>
                  {completed ? <span>已完成 <b>{done}</b> 篇<span aria-hidden="true"> · </span>剩余 <b>{uncompleted.length}</b> 篇</span> : <span>已发布 <b>{group.articles.length}</b> 篇</span>}
                </div>
                {next && <Link href={next.href} prefetch={false} className={styles.next}>
                  <span>{isSeries ? (following ? "下一篇" : "接着补读") : companion ? "配套阅读" : "同类续读"}</span>
                  <b>{next.title}</b>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
