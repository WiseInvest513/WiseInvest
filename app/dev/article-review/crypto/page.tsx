import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BookOpen } from "lucide-react";
import { isDevPreviewEnabled } from "@/lib/identity/dev-preview";
import { getArticleListCover } from "@/lib/article-covers";
import { articleSeries } from "@/lib/article-library";
import { getSeriesReadingState } from "@/lib/article-series";
import { batchDate, getCommissionedReviewDraft, getReviewBatch, previewPath, reviewStages, type ReviewArticle } from "./batch";
import { ReviewReader } from "./reader";
import styles from "./review.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "加密文章审稿 | Wise Invest", robots: { index: false, follow: false } };

function ArticleRows({ articles, isNew, showAll }: { articles: (ReviewArticle & { origin?: string })[]; isNew: boolean; showAll: boolean }) {
  return <ul className={styles.rows}>{articles.map(article =>
    <li key={article.id}>
      <Link href={{ pathname: previewPath, query: showAll ? { article: article.id, view: "all" } : { article: article.id } }} prefetch={false} data-review-article={article.id}>
        <span className={isNew ? styles.newBadge : styles.existingBadge}>{isNew ? (article.origin === "拆稿" ? "新增 · 拆稿" : "新增 · 补缺") : "已有文章"}</span>
        <span>{article.title}</span><ArrowRight size={16} aria-hidden="true" />
      </Link>
    </li>
  )}</ul>;
}

export default async function BatchReviewPage({ searchParams }: { searchParams: Promise<{ article?: string; view?: string }> }) {
  if (!isDevPreviewEnabled()) notFound();
  const { article: selectedId, view } = await searchParams;
  const { published, sections, drafts: available } = getReviewBatch();
  const drafts = reviewStages.flatMap(stage => available.filter(article => article.stage === stage));
  const existing = sections.flatMap(section => section.existing);
  const all = [...drafts, ...existing];
  const showAll = view === "all" || existing.some(article => article.id === selectedId);
  const articles = showAll ? all : drafts;
  if (selectedId !== undefined) {
    const index = articles.findIndex(article => article.id === selectedId);
    const isStandalone = index < 0;
    const selected = isStandalone ? getCommissionedReviewDraft(selectedId) : articles[index];
    if (!selected) notFound();
    const linkedArticles = published.map(({ id, title, categoryId, summary, readTime }) =>
      ({ id, title, categoryId, summary, readTime, coverImage: getArticleListCover(id) }));
    const linkedSeries = articleSeries.map(series => ({
      kind: "series" as const, id: series.id, title: series.title, summary: series.description,
      articleCount: getSeriesReadingState(series, published).publishedCount, coverImage: series.cardArtwork ?? series.artwork,
    }));
    return <ReviewReader article={selected} date={isStandalone ? selected.date ?? batchDate : batchDate} path={previewPath}
      isNew={isStandalone || index < drafts.length} showAll={showAll} ids={isStandalone ? [selected.id] : articles.map(article => article.id)}
      batchIds={all.map(article => article.id)}
      next={isStandalone ? undefined : articles[index + 1]?.id} previous={articles[index - 1]?.id}
      linkedArticles={linkedArticles} linkedSeries={linkedSeries} />;
  }
  return <div className={styles.index}>
    <header className={styles.heading}>
      <BookOpen size={26} aria-hidden="true" />
      <h1>加密文章审稿</h1>
      <p><time dateTime={batchDate}>{batchDate}</time><span>可读新稿 {drafts.length} 篇 · 本轮相关旧文 {existing.length} 篇</span></p>
    </header>
    <nav className={styles.filters} aria-label="按文章状态筛选">
      <Link href={previewPath} prefetch={false} aria-current={!showAll ? "page" : undefined}>只看新增（{drafts.length}）</Link>
      <Link href={previewPath + "?view=all"} prefetch={false} aria-current={showAll ? "page" : undefined}>查看全部（{all.length}）</Link>
    </nav>
    {reviewStages.map(stage => {
      const matching = drafts.filter(article => article.stage === stage);
      if (!matching.length) return null;
      return <section className={styles.section} key={stage}>
        <h2>{stage}<small>{matching.length} 篇新稿</small></h2>
        <ArticleRows articles={matching} isNew showAll={showAll} />
      </section>;
    })}
    {showAll && sections.map(section => <section className={styles.section} key={section.title}>
      <h2>{section.title} <small>{section.existing.length} 篇已有文章</small></h2>
      <ArticleRows articles={section.existing} isNew={false} showAll />
    </section>)}
    <details className={styles.guide}>
      <summary>逐篇待补材料</summary>
      <ul>{drafts.filter(article => article.missing).map(article => <li key={article.id}>
        <Link href={{ pathname: previewPath, query: { article: article.id } }}>{article.title}</Link>
        <p>{article.missing}</p>
      </li>)}</ul>
    </details>
    <nav className={styles.related} aria-label="加密专题">
      <Link href="/crypto" prefetch={false}>加密专题<ArrowRight size={16} /></Link>
    </nav>
  </div>;
}
